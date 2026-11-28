<?php
declare(strict_types=1);

const KRT_MAX_BODY_BYTES = 24576;
const KRT_MAX_ITEMS = 100;
const KRT_MAX_ITEM_LENGTH = 120;
const KRT_RATE_LIMIT_ATTEMPTS = 5;
const KRT_RATE_LIMIT_WINDOW = 900;

function krt_response(int $status, bool $success, string $message, ?string $code = null, array $headers = []): array
{
    $payload = ['success' => $success, 'message' => $message];
    if ($code !== null) $payload['code'] = $code;
    return [
        'status' => $status,
        'headers' => array_merge(['Content-Type' => 'application/json; charset=UTF-8'], $headers),
        'payload' => $payload
    ];
}

function krt_text_length(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function krt_consume_rate_limit(string $directory, string $remoteAddress, int $now): string
{
    if (filter_var($remoteAddress, FILTER_VALIDATE_IP) === false) return 'unavailable';
    if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) return 'unavailable';

    $key = hash('sha256', 'klusrekentools-mail-v1|' . $remoteAddress);
    $file = rtrim($directory, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . $key . '.json';
    $handle = @fopen($file, 'c+');
    if ($handle === false) return 'unavailable';

    try {
        if (!flock($handle, LOCK_EX)) return 'unavailable';
        rewind($handle);
        $raw = stream_get_contents($handle);
        $timestamps = $raw === '' ? [] : json_decode($raw, true);
        if (!is_array($timestamps)) return 'unavailable';
        $cutoff = $now - KRT_RATE_LIMIT_WINDOW;
        $timestamps = array_values(array_filter($timestamps, static fn($value): bool => is_int($value) && $value > $cutoff));
        if (count($timestamps) >= KRT_RATE_LIMIT_ATTEMPTS) return 'limited';
        $timestamps[] = $now;
        rewind($handle);
        if (!ftruncate($handle, 0)) return 'unavailable';
        $encoded = json_encode($timestamps, JSON_UNESCAPED_SLASHES);
        if ($encoded === false || fwrite($handle, $encoded) === false || !fflush($handle)) return 'unavailable';
        return 'allowed';
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

function krt_build_email_message(array $items): string
{
    $rows = '';
    foreach ($items as $item) {
        $safeItem = htmlspecialchars($item, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $rows .= '<li style="margin:0 0 8px;padding:0 0 8px;border-bottom:1px solid #d9dee5;">' . $safeItem . '</li>';
    }

    return '<!doctype html><html lang="nl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>'
        . '<body style="margin:0;background:#f3f0e9;color:#101927;font-family:Arial,sans-serif;line-height:1.6;">'
        . '<div style="max-width:620px;margin:0 auto;padding:24px;">'
        . '<header style="padding:26px;border-radius:16px 16px 0 0;background:#081321;color:#f8fafc;">'
        . '<strong style="color:#ffc400;font-size:13px;letter-spacing:.08em;">KLUSREKENTOOLS</strong>'
        . '<h1 style="margin:8px 0 0;font-size:28px;">Mijn resterende materiaallijst</h1></header>'
        . '<main style="padding:26px;border:1px solid #d4d8de;border-top:0;border-radius:0 0 16px 16px;background:#fffdfa;">'
        . '<p>Dit zijn de materialen die nog niet zijn afgevinkt:</p><ul style="padding-left:22px;">' . $rows . '</ul>'
        . '<p style="margin:24px 0 0;color:#4f5d6d;font-size:13px;">Deze e-mail is verstuurd vanuit Mijn klussen op Klusrekentools.nl.</p>'
        . '</main></div></body></html>';
}

function krt_handle_send_list(array $request, callable $mailSender, string $rateDirectory, int $now): array
{
    if (($request['method'] ?? '') !== 'POST') {
        return krt_response(405, false, 'Deze aanvraagmethode wordt niet ondersteund.', 'method_not_allowed', ['Allow' => 'POST']);
    }

    $contentType = strtolower(trim((string)($request['contentType'] ?? '')));
    if (!preg_match('/^application\/json(?:\s*;|$)/', $contentType)) {
        return krt_response(415, false, 'Verstuur de lijst als JSON.', 'unsupported_media_type');
    }

    $origin = trim((string)($request['origin'] ?? ''));
    $fetchSite = strtolower(trim((string)($request['secFetchSite'] ?? '')));
    if (($origin !== '' && $origin !== 'https://klusrekentools.nl') || ($fetchSite !== '' && $fetchSite !== 'same-origin')) {
        return krt_response(403, false, 'Deze aanvraag is niet toegestaan.', 'forbidden_origin');
    }

    $body = (string)($request['body'] ?? '');
    if (strlen($body) > KRT_MAX_BODY_BYTES) {
        return krt_response(413, false, 'De materiaallijst is te groot om te versturen.', 'payload_too_large');
    }

    try {
        $payload = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
    } catch (Throwable $error) {
        return krt_response(400, false, 'De verzendgegevens zijn ongeldig.', 'invalid_json');
    }

    if (!is_array($payload) || array_is_list($payload)) {
        return krt_response(400, false, 'De verzendgegevens zijn ongeldig.', 'invalid_payload');
    }
    $keys = array_keys($payload);
    sort($keys);
    if ($keys !== ['email', 'items']) {
        return krt_response(400, false, 'Alleen een e-mailadres en materiaallijst zijn toegestaan.', 'invalid_payload');
    }

    if (!is_string($payload['email'])) {
        return krt_response(400, false, 'Vul een geldig e-mailadres in.', 'invalid_email');
    }
    $email = trim($payload['email']);
    if ($email === '' || strlen($email) > 254 || preg_match('/[\r\n]/', $email) || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        return krt_response(400, false, 'Vul een geldig e-mailadres in.', 'invalid_email');
    }

    if (!is_array($payload['items']) || count($payload['items']) < 1 || count($payload['items']) > KRT_MAX_ITEMS) {
        return krt_response(400, false, 'De resterende materiaallijst is ongeldig.', 'invalid_items');
    }
    $items = [];
    foreach ($payload['items'] as $item) {
        if (!is_string($item)) return krt_response(400, false, 'De resterende materiaallijst is ongeldig.', 'invalid_items');
        $item = trim($item);
        if ($item === '' || krt_text_length($item) > KRT_MAX_ITEM_LENGTH) {
            return krt_response(400, false, 'De resterende materiaallijst is ongeldig.', 'invalid_items');
        }
        $items[] = $item;
    }

    $rateState = krt_consume_rate_limit($rateDirectory, (string)($request['remoteAddr'] ?? ''), $now);
    if ($rateState === 'limited') {
        return krt_response(429, false, 'Er zijn te veel verzendpogingen. Probeer het over 15 minuten opnieuw.', 'rate_limited', ['Retry-After' => '900']);
    }
    if ($rateState !== 'allowed') {
        return krt_response(503, false, 'Verzenden is tijdelijk niet beschikbaar. Probeer het later opnieuw.', 'rate_limit_unavailable');
    }

    $subject = '=?UTF-8?B?' . base64_encode('Mijn klussen – resterende materiaallijst') . '?=';
    $headers = implode("\r\n", [
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'From: Klusrekentools <no-reply@klusrekentools.nl>',
        'Reply-To: no-reply@klusrekentools.nl',
        'X-Mailer: Klusrekentools'
    ]);
    $sent = $mailSender($email, $subject, krt_build_email_message($items), $headers);
    if (!$sent) {
        return krt_response(500, false, 'De lijst kon niet worden verzonden. Probeer het later opnieuw.', 'mail_failed');
    }

    return krt_response(200, true, 'De resterende lijst is verzonden. Controleer ook je map met ongewenste e-mail.');
}

function krt_run_send_list(): void
{
    $request = [
        'method' => $_SERVER['REQUEST_METHOD'] ?? '',
        'contentType' => $_SERVER['CONTENT_TYPE'] ?? '',
        'origin' => $_SERVER['HTTP_ORIGIN'] ?? '',
        'secFetchSite' => $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '',
        'remoteAddr' => $_SERVER['REMOTE_ADDR'] ?? '',
        'body' => file_get_contents('php://input') ?: ''
    ];
    $mailSender = static fn(string $to, string $subject, string $message, string $headers): bool => mail($to, $subject, $message, $headers);
    $rateDirectory = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'klusrekentools-mail-rate-v1';
    $response = krt_handle_send_list($request, $mailSender, $rateDirectory, time());
    http_response_code($response['status']);
    foreach ($response['headers'] as $name => $value) header($name . ': ' . $value);
    echo json_encode($response['payload'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

if (!defined('KRT_SEND_LIST_NO_AUTO_RUN')) krt_run_send_list();

