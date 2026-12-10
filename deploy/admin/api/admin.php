<?php
declare(strict_types=1);
// Control panel API. Same-site only (no CORS). Everything except "state", "setup" and "login" needs a signed-in session.
require __DIR__ . '/_lib.php';

header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
$a = (string)($_GET['a'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

function user_ok(string $u): bool { return (bool)preg_match('/^[a-z0-9._-]{3,32}$/', $u); }
function pass_ok(string $p): bool { return strlen($p) >= 10 && strlen($p) <= 200 && preg_match('/[A-Za-z\x{0600}-\x{06FF}]/u', $p) && preg_match('/\d/', $p); }
function login_session(string $u): void {
  sess_cleanup();
  session_regenerate_id(true);
  $_SESSION['u'] = $u;
  $_SESSION['t'] = $_SESSION['l'] = time();
  $_SESSION['csrf'] = bin2hex(random_bytes(24));
}

switch ($a) {
  case 'state': {
    if ($method !== 'GET') fail('method', 405);
    sess();
    $auth = data_read('auth', []);
    $in = authed();
    out(['ok' => true, 'setup' => !empty($auth['hash']), 'auth' => $in, 'user' => $in ? $_SESSION['u'] : null,
         'csrf' => $_SESSION['csrf'], 'site' => (string)cfg('site_url', ''), 'maxUpload' => (int)cfg('max_upload', 5242880)]);
  }

  case 'setup': {
    need_post();
    rate_check();
    $b = body_json();
    if (!empty(data_read('auth', [])['hash'])) fail('setup_done', 409);
    $tok = (string)($b['token'] ?? '');
    $u = strtolower(trim((string)($b['user'] ?? '')));
    $p = (string)($b['password'] ?? '');
    $real = (string)cfg('setup_token', '');
    if (strlen($real) < 16 || $real === 'CHANGE_ME_SETUP_TOKEN' || !hash_equals($real, $tok)) { rate_fail(); fail('bad_token', 403); }
    if (!user_ok($u)) fail('bad_user', 422);
    if (!pass_ok($p)) fail('weak_password', 422);
    $done = with_lock(function () use ($u, $p) {
      if (!empty(data_read('auth', [])['hash'])) return false;
      data_write('auth', ['user' => $u, 'hash' => password_hash($p, PASSWORD_DEFAULT), 'created' => gmdate('c')]);
      return true;
    });
    if (!$done) fail('setup_done', 409);
    rate_ok();
    login_session($u);
    out(['ok' => true, 'csrf' => $_SESSION['csrf'], 'user' => $u]);
  }

  case 'login': {
    need_post();
    rate_check();
    $b = body_json();
    $auth = data_read('auth', []);
    if (empty($auth['hash'])) fail('not_setup', 409);
    $u = strtolower(trim((string)($b['user'] ?? '')));
    $p = (string)($b['password'] ?? '');
    $ok = password_verify($p, (string)$auth['hash']);
    $same = hash_equals((string)$auth['user'], $u);
    if (!$ok || !$same || strlen($p) > 1000) { rate_fail(); fail('bad_login', 401); }
    if (password_needs_rehash((string)$auth['hash'], PASSWORD_DEFAULT)) {
      with_lock(function () use ($auth, $p) { $auth['hash'] = password_hash($p, PASSWORD_DEFAULT); data_write('auth', $auth); });
    }
    rate_ok();
    login_session($u);
    out(['ok' => true, 'csrf' => $_SESSION['csrf'], 'user' => $u]);
  }

  case 'logout': {
    need_post();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
      $p = session_get_cookie_params();
      setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => (bool)$p['secure'], 'httponly' => true, 'samesite' => 'Strict']);
    }
    session_destroy();
    out(['ok' => true]);
  }

  case 'password': {
    need_auth(); need_post();
    rate_check();
    $b = body_json();
    $old = (string)($b['old'] ?? ''); $new = (string)($b['new'] ?? '');
    $auth = data_read('auth', []);
    if (!password_verify($old, (string)($auth['hash'] ?? ''))) { rate_fail(); fail('bad_login', 401); }
    if (!pass_ok($new)) fail('weak_password', 422);
    with_lock(function () use ($auth, $new) { $auth['hash'] = password_hash($new, PASSWORD_DEFAULT); data_write('auth', $auth); });
    rate_ok();
    session_regenerate_id(true);
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
    out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
  }

  case 'list': {
    if ($method !== 'GET') fail('method', 405);
    need_auth();
    $news = sorted_news(data_read('news', []));
    foreach ($news as &$n) if (!empty($n['img'])) $n['imgUrl'] = public_base() . '/uploads/' . $n['img'];
    unset($n);
    out(['ok' => true, 'news' => $news]);
  }

  case 'save': {
    need_auth(); need_post();
    $b = body_json();
    $s = $b['story'] ?? null;
    if (!is_array($s)) fail('bad_request');
    $clean = clean_story($s);
    $id = $s['id'] ?? '';
    if ($id !== '' && $id !== null && (!is_string($id) || !preg_match(ID_RE, $id))) fail('invalid', 422, ['field' => 'id']);
    $saved = with_lock(function () use ($clean, $id) {
      $news = data_read('news', []);
      $clean['u'] = gmdate('c');
      if ($id) {
        $found = false;
        foreach ($news as $i => $n) if ($n['id'] === $id) { $clean['id'] = $id; $news[$i] = $clean; $found = true; break; }
        if (!$found) return null;
      } else {
        if (count($news) >= 500) fail('limit', 409);
        $clean['id'] = bin2hex(random_bytes(8));
        $news[] = $clean;
      }
      data_write('news', array_values($news));
      purge_orphans($news);
      return $clean;
    });
    if ($saved === null) fail('not_found', 404);
    if (!empty($saved['img'])) $saved['imgUrl'] = public_base() . '/uploads/' . $saved['img'];
    out(['ok' => true, 'story' => $saved]);
  }

  case 'delete': {
    need_auth(); need_post();
    $b = body_json();
    $id = (string)($b['id'] ?? '');
    if (!preg_match(ID_RE, $id)) fail('invalid', 422, ['field' => 'id']);
    $ok = with_lock(function () use ($id) {
      $news = data_read('news', []);
      $keep = array_values(array_filter($news, function ($n) use ($id) { return $n['id'] !== $id; }));
      if (count($keep) === count($news)) return false;
      data_write('news', $keep);
      // the removed story's image goes right away if nothing else uses it
      $ref = referenced_images($keep);
      foreach ($news as $n) if ($n['id'] === $id && !empty($n['img']) && !isset($ref[$n['img']])) @unlink(UPLOAD_DIR . '/' . $n['img']);
      return true;
    });
    if (!$ok) fail('not_found', 404);
    out(['ok' => true]);
  }

  case 'upload': {
    need_auth(); need_post();
    $f = $_FILES['file'] ?? null;
    if (!$f || !is_array($f) || ($f['error'] ?? 4) !== UPLOAD_ERR_OK) {
      $e = (int)($f['error'] ?? 4);
      fail(($e === UPLOAD_ERR_INI_SIZE || $e === UPLOAD_ERR_FORM_SIZE) ? 'upload_big' : 'upload_failed', 400);
    }
    if (!is_uploaded_file($f['tmp_name'])) fail('upload_failed');
    if ((int)$f['size'] > (int)cfg('max_upload', 5242880)) fail('upload_big', 413);
    if (!function_exists('imagecreatetruecolor')) fail('no_gd', 501);
    $count = count(glob(UPLOAD_DIR . '/*.{jpg,png,webp}', GLOB_BRACE) ?: []);
    if ($count >= 600) fail('limit', 409);

    $info = @getimagesize($f['tmp_name']);
    if (!$info) fail('upload_type', 415);
    $fi = new finfo(FILEINFO_MIME_TYPE);
    $mime = (string)$fi->file($f['tmp_name']);
    $map = ['image/jpeg' => [IMAGETYPE_JPEG, 'jpg'], 'image/png' => [IMAGETYPE_PNG, 'png'], 'image/webp' => [IMAGETYPE_WEBP, 'webp']];
    if (!isset($map[$mime]) || $map[$mime][0] !== $info[2]) fail('upload_type', 415);
    $ext = $map[$mime][1];
    $w = (int)$info[0]; $h = (int)$info[1];
    if ($w < 1 || $h < 1 || $w > 8000 || $h > 8000 || $w * $h > 24000000 || memory_get_usage() + $w * $h * 6 > mem_limit_bytes()) fail('upload_dims', 413);

    $src = null;
    if ($ext === 'jpg') $src = @imagecreatefromjpeg($f['tmp_name']);
    elseif ($ext === 'png') $src = @imagecreatefrompng($f['tmp_name']);
    elseif (function_exists('imagecreatefromwebp')) $src = @imagecreatefromwebp($f['tmp_name']);
    if (!$src) fail('upload_type', 415);
    if ($ext === 'jpg' && function_exists('exif_read_data') && function_exists('imagerotate')) {
      $ex = @exif_read_data($f['tmp_name']);
      $o = (int)($ex['Orientation'] ?? 1);
      $deg = [3 => 180, 6 => -90, 8 => 90][$o] ?? 0;
      if ($deg) { $r = imagerotate($src, $deg, 0); if ($r) { imagedestroy($src); $src = $r; } }
    }
    $w = imagesx($src); $h = imagesy($src);
    $max = 1600; $sc = min(1, $max / max($w, $h));
    $nw = max(1, (int)round($w * $sc)); $nh = max(1, (int)round($h * $sc));
    $dst = imagecreatetruecolor($nw, $nh);
    if ($ext !== 'jpg') {
      imagealphablending($dst, false); imagesavealpha($dst, true);
      imagefilledrectangle($dst, 0, 0, $nw, $nh, imagecolorallocatealpha($dst, 0, 0, 0, 127));
    } else {
      imagefilledrectangle($dst, 0, 0, $nw, $nh, imagecolorallocate($dst, 255, 255, 255));
    }
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
    imagedestroy($src);
    ob_start();
    if ($ext === 'jpg') imagejpeg($dst, null, 85);
    elseif ($ext === 'png') imagepng($dst, null, 6);
    else { if (!function_exists('imagewebp')) { ob_end_clean(); fail('upload_type', 415); } imagewebp($dst, null, 85); }
    $bytes = ob_get_clean();
    imagedestroy($dst);
    if ($bytes === false || $bytes === '') fail('upload_failed', 500);
    $name = bin2hex(random_bytes(8)) . '.' . $ext;
    if (@file_put_contents(UPLOAD_DIR . '/' . $name, $bytes, LOCK_EX) === false) fail('upload_failed', 500);
    @chmod(UPLOAD_DIR . '/' . $name, 0644);
    out(['ok' => true, 'img' => $name, 'imgUrl' => public_base() . '/uploads/' . $name]);
  }

  default:
    fail('not_found', 404);
}
