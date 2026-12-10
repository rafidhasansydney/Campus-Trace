<?php
declare(strict_types=1);

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if ($path === '/api/index.php') {
    require __DIR__ . '/api/index.php';
    return true;
}
if ($path === '/') {
    header('Location: /reports.html', true, 302);
    return true;
}

$public = realpath(__DIR__ . DIRECTORY_SEPARATOR . 'public');
$requestPath = is_string($path) ? rawurldecode($path) : '';
$file = $public !== false && !str_contains($requestPath, "\0")
    ? realpath($public . $requestPath)
    : false;
if ($file !== false && str_starts_with($file, $public . DIRECTORY_SEPARATOR) && is_file($file)) {
    return false;
}

http_response_code(404);
header('Content-Type: text/html; charset=utf-8');
readfile(__DIR__ . '/public/404.html');
