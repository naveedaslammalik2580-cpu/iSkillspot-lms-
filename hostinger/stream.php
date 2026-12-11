<?php
declare(strict_types=1);

ini_set('display_errors', '0');

function video_stream_error(int $status, string $message): void
{
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store, private');
    header('X-Content-Type-Options: nosniff');
    echo $message;
    exit;
}

function base64url_decode_strict(string $value)
{
    if ($value === '' || !preg_match('/^[A-Za-z0-9_-]+$/D', $value)) {
        return false;
    }

    $base64 = strtr($value, '-_', '+/');
    $base64 .= str_repeat('=', (4 - (strlen($base64) % 4)) % 4);
    return base64_decode($base64, true);
}

$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : '';
if ($method !== 'GET' && $method !== 'HEAD') {
    header('Allow: GET, HEAD');
    video_stream_error(405, 'Method not allowed.');
}

$configPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'video-stream-config.php';
if (!is_file($configPath)) {
    error_log('Private video stream config is missing.');
    video_stream_error(500, 'Video streaming is not configured.');
}

$config = require $configPath;
if (!is_array($config) || !isset($config['secret'], $config['video_dir']) ||
    !is_string($config['secret']) || strlen($config['secret']) < 32 ||
    !is_string($config['video_dir'])) {
    error_log('Private video stream config is invalid.');
    video_stream_error(500, 'Video streaming is not configured.');
}

$videoRoot = realpath($config['video_dir']);
if ($videoRoot === false || !is_dir($videoRoot)) {
    error_log('Private video directory is missing or unreadable.');
    video_stream_error(500, 'Video storage is not configured.');
}

$token = isset($_GET['token']) && is_string($_GET['token']) ? $_GET['token'] : '';
if ($token === '' || strlen($token) > 4096) {
    video_stream_error(403, 'Invalid video access pass.');
}

$parts = explode('.', $token);
if (count($parts) !== 3) {
    video_stream_error(403, 'Invalid video access pass.');
}

$headerJson = base64url_decode_strict($parts[0]);
$payloadJson = base64url_decode_strict($parts[1]);
$signature = base64url_decode_strict($parts[2]);
if ($headerJson === false || $payloadJson === false || $signature === false) {
    video_stream_error(403, 'Invalid video access pass.');
}

$headerData = json_decode($headerJson, true);
$claims = json_decode($payloadJson, true);
if (!is_array($headerData) || !is_array($claims) ||
    !isset($headerData['alg'], $headerData['typ']) ||
    $headerData['alg'] !== 'HS256' || $headerData['typ'] !== 'JWT') {
    video_stream_error(403, 'Invalid video access pass.');
}

$expectedSignature = hash_hmac('sha256', $parts[0] . '.' . $parts[1], $config['secret'], true);
if (!hash_equals($expectedSignature, $signature)) {
    video_stream_error(403, 'Invalid video access pass.');
}

$now = time();
if (!isset($claims['iss'], $claims['aud'], $claims['sub'], $claims['lesson'], $claims['file'],
        $claims['iat'], $claims['exp']) ||
    $claims['iss'] !== 'iskillspot-lms' ||
    $claims['aud'] !== 'iskillspot-video-stream' ||
    !is_string($claims['sub']) || $claims['sub'] === '' ||
    !is_string($claims['lesson']) || $claims['lesson'] === '' ||
    !is_string($claims['file']) ||
    !is_int($claims['iat']) || !is_int($claims['exp']) ||
    $claims['iat'] > $now + 60 ||
    $claims['exp'] <= $now ||
    $claims['exp'] <= $claims['iat'] ||
    $claims['exp'] - $claims['iat'] > 3600 ||
    !preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{0,179}\.mp4$/iD', $claims['file'])) {
    video_stream_error(403, 'Invalid or expired video access pass.');
}

$rootPrefix = rtrim($videoRoot, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR;
$filePath = realpath($rootPrefix . $claims['file']);
if ($filePath === false || strncmp($filePath, $rootPrefix, strlen($rootPrefix)) !== 0 || !is_file($filePath)) {
    video_stream_error(404, 'Video not found.');
}

$fileSize = filesize($filePath);
$handle = $fileSize === false || $fileSize < 1 ? false : fopen($filePath, 'rb');
if ($fileSize === false || $fileSize < 1 || $handle === false) {
    video_stream_error(500, 'Video could not be opened.');
}

$start = 0;
$end = $fileSize - 1;
$status = 200;
$range = isset($_SERVER['HTTP_RANGE']) ? $_SERVER['HTTP_RANGE'] : '';
if ($range !== '') {
    if (!preg_match('/^bytes=(\d*)-(\d*)$/D', $range, $matches) ||
        ($matches[1] === '' && $matches[2] === '') ||
        strlen($matches[1]) > 18 || strlen($matches[2]) > 18) {
        header('Content-Range: bytes */' . $fileSize);
        fclose($handle);
        video_stream_error(416, 'Requested video range is not available.');
    }

    if ($matches[1] === '') {
        $suffixLength = (int)$matches[2];
        if ($suffixLength < 1) {
            header('Content-Range: bytes */' . $fileSize);
            fclose($handle);
            video_stream_error(416, 'Requested video range is not available.');
        }
        $start = max(0, $fileSize - $suffixLength);
    } else {
        $start = (int)$matches[1];
        $end = $matches[2] === '' ? $fileSize - 1 : (int)$matches[2];
    }

    if ($start >= $fileSize || $end < $start) {
        header('Content-Range: bytes */' . $fileSize);
        fclose($handle);
        video_stream_error(416, 'Requested video range is not available.');
    }

    $end = min($end, $fileSize - 1);
    if (fseek($handle, $start) !== 0) {
        fclose($handle);
        video_stream_error(500, 'Video could not be read.');
    }
    $status = 206;
}

$bytesToSend = $end - $start + 1;
while (ob_get_level() > 0) {
    ob_end_clean();
}
ini_set('zlib.output_compression', '0');

http_response_code($status);
header('Content-Type: video/mp4');
header('Content-Disposition: inline; filename="' . $claims['file'] . '"');
header('Content-Length: ' . $bytesToSend);
header('Accept-Ranges: bytes');
header('Cache-Control: private, no-store, no-cache, must-revalidate');
header('Pragma: no-cache');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Accel-Buffering: no');
if ($status === 206) {
    header('Content-Range: bytes ' . $start . '-' . $end . '/' . $fileSize);
}

if ($method === 'HEAD') {
    fclose($handle);
    exit;
}

$remaining = $bytesToSend;
while ($remaining > 0 && !connection_aborted()) {
    $chunk = fread($handle, min(1024 * 1024, $remaining));
    if ($chunk === false || $chunk === '') {
        break;
    }
    echo $chunk;
    $remaining -= strlen($chunk);
    flush();
}

fclose($handle);
