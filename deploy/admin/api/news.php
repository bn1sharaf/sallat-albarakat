<?php
declare(strict_types=1);
// Public feed: published stories only. Read by the website.
require __DIR__ . '/_lib.php';

$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
header('Vary: Origin');
if ($origin !== '' && in_array($origin, (array)cfg('allowed_origins', []), true)) {
  header('Access-Control-Allow-Origin: ' . $origin);
  header('Access-Control-Allow-Methods: GET, OPTIONS');
  header('Access-Control-Allow-Headers: Accept');
  header('Access-Control-Max-Age: 600');
}
$m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($m === 'OPTIONS') { http_response_code(204); exit; }
if ($m !== 'GET' && $m !== 'HEAD') fail('method', 405);

$news = array_values(array_filter(data_read('news', []), function ($n) { return ($n['st'] ?? '') === 'pub'; }));
$news = array_map('story_public', sorted_news($news));
out(['ok' => true, 'news' => $news], 200, ['Cache-Control: public, max-age=60']);
