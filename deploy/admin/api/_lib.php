<?php
declare(strict_types=1);
// Shared helpers. Never opened directly (blocked in api/.htaccess).

define('BB_ROOT', dirname(__DIR__));
define('DATA_DIR', BB_ROOT . '/data');
define('UPLOAD_DIR', BB_ROOT . '/uploads');
define('DATA_HEAD', "<?php http_response_code(403); exit; ?>\n");
define('IMG_RE', '/^[a-f0-9]{16}\.(jpg|png|webp)$/');
define('ID_RE', '/^[a-f0-9]{16}$/');

$CFG = require __DIR__ . '/config.php';
function cfg(string $k, $d = null) { global $CFG; return $CFG[$k] ?? $d; }
date_default_timezone_set((string)cfg('timezone', 'Asia/Riyadh'));

/* ---------- output ---------- */
function out($data, int $code = 200, array $hdr = []): void {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('X-Content-Type-Options: nosniff');
  foreach ($hdr as $h) header($h);
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
  exit;
}
function fail(string $code, int $http = 400, array $extra = []): void {
  out(['ok' => false, 'error' => $code] + $extra, $http, ['Cache-Control: no-store']);
}

/* ---------- request helpers ---------- */
function is_https(): bool {
  if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') return true;
  if (strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https') return true;
  $cf = (string)($_SERVER['HTTP_CF_VISITOR'] ?? '');
  return $cf !== '' && strpos($cf, '"scheme":"https"') !== false;
}
function own_origin(): string {
  $h = (string)($_SERVER['HTTP_HOST'] ?? '');
  if (!preg_match('/^[A-Za-z0-9.\-]+(:\d{1,5})?$/', $h)) $h = 'localhost';
  return (is_https() ? 'https://' : 'http://') . $h;
}
function public_base(): string {
  $b = rtrim((string)cfg('public_base', ''), '/');
  return $b !== '' ? $b : own_origin();
}
function client_ip(): string {
  foreach (['HTTP_CF_CONNECTING_IP', 'REMOTE_ADDR'] as $k) {
    $v = (string)($_SERVER[$k] ?? '');
    if ($v !== '' && filter_var($v, FILTER_VALIDATE_IP)) return $v;
  }
  return '0.0.0.0';
}
function body_json(): array {
  $len = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
  if ($len > 1048576) fail('too_big', 413);
  $raw = file_get_contents('php://input');
  if ($raw === false || $raw === '') return [];
  $j = json_decode($raw, true);
  if (!is_array($j)) fail('bad_request');
  return $j;
}

/* ---------- storage: JSON files that cannot be downloaded ---------- */
function data_path(string $n): string { return DATA_DIR . '/' . $n . '.data.php'; }
function data_read(string $n, array $def = []): array {
  $p = data_path($n);
  if (!is_file($p)) return $def;
  $c = @file_get_contents($p);
  if ($c === false || strncmp($c, DATA_HEAD, strlen(DATA_HEAD)) !== 0) return $def;
  $j = json_decode(substr($c, strlen(DATA_HEAD)), true);
  return is_array($j) ? $j : $def;
}
function data_write(string $n, array $v): void {
  $p = data_path($n);
  $tmp = DATA_DIR . '/' . $n . '.tmp-' . bin2hex(random_bytes(4)) . '.php';
  $j = json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR);
  if (@file_put_contents($tmp, DATA_HEAD . $j, LOCK_EX) === false) fail('server', 500);
  @chmod($tmp, 0640);
  if (!@rename($tmp, $p)) { @unlink($tmp); fail('server', 500); }
}
function with_lock(callable $f) {
  $h = @fopen(DATA_DIR . '/.lock', 'c');
  if (!$h) fail('server', 500);
  flock($h, LOCK_EX);
  try { return $f(); } finally { flock($h, LOCK_UN); fclose($h); }
}

/* ---------- session / CSRF ---------- */
function sess(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  $dir = DATA_DIR . '/sessions';
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  if (is_dir($dir) && is_writable($dir)) session_save_path($dir);
  session_name('bbadm');
  ini_set('session.use_strict_mode', '1');
  ini_set('session.use_only_cookies', '1');
  ini_set('session.gc_maxlifetime', '43200');
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Strict']);
  session_start();
  if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
}
function sess_cleanup(): void {
  $dir = DATA_DIR . '/sessions';
  foreach (@glob($dir . '/sess_*') ?: [] as $f) if (@filemtime($f) < time() - 172800) @unlink($f);
}
function authed(): bool {
  sess();
  if (empty($_SESSION['u'])) return false;
  $now = time();
  if ($now - (int)($_SESSION['t'] ?? 0) > 28800 || $now - (int)($_SESSION['l'] ?? 0) > 43200) {
    $_SESSION = []; return false;
  }
  $_SESSION['t'] = $now;
  return true;
}
function need_auth(): void { if (!authed()) fail('auth_required', 401); }
function need_post(): void {
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('method', 405);
  sess();
  $h = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
  $t = (string)($_SESSION['csrf'] ?? '');
  if ($t === '' || !hash_equals($t, $h)) fail('bad_csrf', 403);
  $o = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
  if ($o !== '' && $o !== own_origin()) fail('bad_origin', 403);
}

/* ---------- login attempt limits ---------- */
function rate_check(): void {
  $ip = hash('sha256', client_ip());
  $now = time();
  $r = data_read('rate', []);
  foreach (['g' => 'g', 'i' => $ip] as $k => $key) {
    $e = $r[$key] ?? null;
    if ($e && ($e['l'] ?? 0) > $now) fail('locked', 429, ['retry' => (int)$e['l'] - $now]);
  }
}
function rate_fail(): void {
  with_lock(function () {
    $ip = hash('sha256', client_ip());
    $now = time();
    $r = data_read('rate', []);
    foreach ($r as $k => $e) if (($e['t'] ?? 0) < $now - 900 && ($e['l'] ?? 0) < $now) unset($r[$k]);
    foreach (['g' => 30, $ip => 5] as $key => $max) {
      $e = $r[$key] ?? ['c' => 0, 't' => $now, 'l' => 0];
      if ($e['t'] < $now - 900) $e = ['c' => 0, 't' => $now, 'l' => 0];
      $e['c']++;
      if ($e['c'] >= $max) $e['l'] = $now + 900;
      $r[$key] = $e;
    }
    data_write('rate', $r);
  });
}
function rate_ok(): void {
  with_lock(function () {
    $ip = hash('sha256', client_ip());
    $r = data_read('rate', []);
    unset($r[$ip]);
    data_write('rate', $r);
  });
}

/* ---------- text validation ---------- */
function ulen(string $s): int { return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : (int)preg_match_all('/./su', $s); }
function clean_text($v, int $max, bool $multiline, string $field): string {
  if ($v === null) return '';
  if (!is_string($v)) fail('invalid', 422, ['field' => $field]);
  if (preg_match('//u', $v) !== 1) fail('invalid', 422, ['field' => $field]);
  $v = str_replace(["\r\n", "\r"], "\n", $v);
  $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v);
  if (!$multiline) $v = preg_replace('/\s+/u', ' ', $v);
  $v = trim((string)$v);
  if (ulen($v) > $max) fail('too_long', 422, ['field' => $field, 'max' => $max]);
  return $v;
}
function clean_story(array $s): array {
  $b = $s['b'] ?? null;
  if (!is_int($b) || $b < -1 || $b > 4) fail('invalid', 422, ['field' => 'b']);
  $d = $s['d'] ?? '';
  if (!is_string($d) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $d, $m) || !checkdate((int)$m[2], (int)$m[3], (int)$m[1]) || (int)$m[1] < 2000 || (int)$m[1] > 2100)
    fail('invalid', 422, ['field' => 'd']);
  $st = $s['st'] ?? 'pub';
  if ($st !== 'pub' && $st !== 'draft') fail('invalid', 422, ['field' => 'st']);
  $out = ['b' => $b, 'd' => $d, 'st' => $st];
  foreach (['t' => [150, false], 'x' => [400, true], 'bd' => [8000, true]] as $k => $cfgf) {
    $src = $s[$k] ?? [];
    if (!is_array($src)) fail('invalid', 422, ['field' => $k]);
    $out[$k] = [
      'en' => clean_text($src['en'] ?? '', $cfgf[0], $cfgf[1], $k . '_en'),
      'ar' => clean_text($src['ar'] ?? '', $cfgf[0], $cfgf[1], $k . '_ar'),
    ];
  }
  if ($out['t']['en'] === '' && $out['t']['ar'] === '') fail('need_title', 422, ['field' => 't_ar']);
  $img = $s['img'] ?? '';
  if (!is_string($img)) fail('invalid', 422, ['field' => 'img']);
  if ($img !== '') {
    if (!preg_match(IMG_RE, $img) || !is_file(UPLOAD_DIR . '/' . $img)) fail('invalid', 422, ['field' => 'img']);
  }
  $out['img'] = $img;
  return $out;
}

/* ---------- images ---------- */
function referenced_images(array $news): array {
  $set = [];
  foreach ($news as $n) if (!empty($n['img'])) $set[$n['img']] = true;
  return $set;
}
function purge_orphans(array $news): void {
  $ref = referenced_images($news);
  foreach (@glob(UPLOAD_DIR . '/*.{jpg,png,webp}', GLOB_BRACE) ?: [] as $f) {
    $b = basename($f);
    if (!isset($ref[$b]) && preg_match(IMG_RE, $b) && @filemtime($f) < time() - 86400) @unlink($f);
  }
}
function mem_limit_bytes(): int {
  $v = trim((string)ini_get('memory_limit'));
  if ($v === '' || $v === '-1') return PHP_INT_MAX;
  $n = (int)$v; $u = strtolower(substr($v, -1));
  if ($u === 'g') $n *= 1073741824; elseif ($u === 'm') $n *= 1048576; elseif ($u === 'k') $n *= 1024;
  return $n;
}
function story_public(array $n): array {
  $o = ['id' => $n['id'], 'b' => $n['b'], 'd' => $n['d'], 't' => $n['t'], 'x' => $n['x'], 'bd' => $n['bd'], 'img' => $n['img'] ?? ''];
  if ($o['img'] !== '') $o['imgUrl'] = public_base() . '/uploads/' . $o['img'];
  return $o;
}
function sorted_news(array $news): array {
  usort($news, function ($a, $b) {
    $c = strcmp((string)$b['d'], (string)$a['d']);
    return $c !== 0 ? $c : strcmp((string)($b['u'] ?? ''), (string)($a['u'] ?? ''));
  });
  return $news;
}
