<?php
/**
 * CalcuBati — endpoint voor offerteaanvragen (/api/lead.php).
 *
 * GET  → beschikbaarheid + formuliertoken.
 * POST → JSON-aanvraag; server-side validatie, spambeperking, idempotentie, servergegenereerde referentie.
 *
 * De modus wordt UITSLUITEND bepaald door de privéconfiguratie buiten de webroot:
 *   off  (standaard) : niets accepteren.
 *   test             : valideren en een referentie teruggeven; NIETS naar een partner of per e-mail versturen.
 *   live             : alleen als er een partneradapter is geïnstalleerd; zonder adapter = niet beschikbaar.
 * Er worden geen persoonsgegevens gelogd of opgeslagen; alleen referentie, tijd, categorie, departement en status.
 * Vereist PHP >= 8.1.
 */
declare(strict_types=1);

interface CalcuBatiPartnerAdapter
{
    /**
     * Verstuurt één aanvraag naar één partner.
     * @return array{status: 'accepted'|'rejected'|'timeout'|'error', partnerReference?: string}
     */
    public function send(array $lead, int $timeoutSeconds): array;
}

const CF_PLACEHOLDER_SECRET = 'VERVANG-DOOR-EEN-LANGE-WILLEKEURIGE-WAARDE';
const CF_MAX_BODY = 8192;

function cf_respond(int $status, array $data): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function cf_config(): array
{
    $path = getenv('CALCUBATI_LEAD_CONFIG') ?: dirname(__DIR__, 2) . '/private/calcubati-lead.config.php';
    if (!is_file($path)) {
        return ['mode' => 'off', '_problem' => 'config_missing'];
    }
    $config = require $path;
    if (!is_array($config)) {
        return ['mode' => 'off', '_problem' => 'config_invalid'];
    }
    $config += [
        'mode' => 'off', 'secret' => '', 'data_dir' => dirname($path) . '/calcubati-data',
        'allowed_origins' => [], 'categories' => [], 'rate_limit_per_hour' => 5, 'min_form_seconds' => 3,
        'partner' => null, 'partner_timeout_seconds' => 8,
    ];
    if (!in_array($config['mode'], ['off', 'test', 'live'], true)) {
        $config['mode'] = 'off';
        $config['_problem'] = 'mode_invalid';
    }
    if ($config['mode'] !== 'off' && (strlen((string) $config['secret']) < 32 || $config['secret'] === CF_PLACEHOLDER_SECRET)) {
        $config['mode'] = 'off';
        $config['_problem'] = 'secret_missing';
    }
    return $config;
}

function cf_partner(array $config): ?CalcuBatiPartnerAdapter
{
    $class = $config['partner'];
    if (!is_string($class) || !preg_match('/^[A-Za-z][A-Za-z0-9_]{2,60}$/', $class)) {
        return null;
    }
    $file = dirname((string) $config['data_dir']) . '/calcubati-partners/' . $class . '.php';
    if (!class_exists($class, false) && is_file($file)) {
        require_once $file;
    }
    if (!class_exists($class, false)) {
        return null;
    }
    $adapter = new $class($config);
    return $adapter instanceof CalcuBatiPartnerAdapter ? $adapter : null;
}

/** Bepaalt of aanvragen aangenomen worden. */
function cf_availability(array $config): array
{
    if ($config['mode'] === 'test') {
        return ['accepting' => true, 'mode' => 'test'];
    }
    if ($config['mode'] === 'live') {
        return cf_partner($config) ? ['accepting' => true, 'mode' => 'live'] : ['accepting' => false, 'mode' => 'off', 'reason' => 'no_partner'];
    }
    return ['accepting' => false, 'mode' => 'off', 'reason' => $config['_problem'] ?? 'disabled'];
}

function cf_b64(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

function cf_token(array $config): string
{
    $ts = (string) time();
    return $ts . '.' . cf_b64(hash_hmac('sha256', 'form|' . $ts, (string) $config['secret'], true));
}

function cf_token_valid(array $config, mixed $token): bool
{
    if (!is_string($token) || !preg_match('/^(\d{9,11})\.([A-Za-z0-9_-]{20,60})$/', $token, $m)) {
        return false;
    }
    $expected = cf_b64(hash_hmac('sha256', 'form|' . $m[1], (string) $config['secret'], true));
    if (!hash_equals($expected, $m[2])) {
        return false;
    }
    $age = time() - (int) $m[1];
    return $age >= (int) $config['min_form_seconds'] && $age <= 7200;
}

/** Leest/wijzigt een klein JSON-bestand onder een exclusieve lock. */
function cf_with_store(array $config, string $name, callable $fn): mixed
{
    $dir = (string) $config['data_dir'];
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        throw new RuntimeException('storage');
    }
    $fh = @fopen($dir . '/' . $name, 'c+');
    if (!$fh) {
        throw new RuntimeException('storage');
    }
    try {
        flock($fh, LOCK_EX);
        $raw = stream_get_contents($fh);
        $data = $raw ? (json_decode($raw, true) ?: []) : [];
        [$result, $data] = $fn($data);
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, json_encode($data));
        fflush($fh);
        return $result;
    } finally {
        flock($fh, LOCK_UN);
        fclose($fh);
    }
}

function cf_append_record(array $config, array $record): void
{
    $line = json_encode($record, JSON_UNESCAPED_UNICODE) . "\n";
    @file_put_contents(rtrim((string) $config['data_dir'], '/') . '/requests.jsonl', $line, FILE_APPEND | LOCK_EX);
}

function cf_client_hash(array $config): string
{
    return hash_hmac('sha256', 'ip|' . ($_SERVER['REMOTE_ADDR'] ?? ''), (string) $config['secret']);
}

/** @return array{0: array, 1: array} [schone waarden, fouten] */
function cf_validate(array $in, array $config): array
{
    $errors = [];
    $str = static fn($v) => is_string($v) ? trim($v) : '';
    $clean = [
        'category' => $str($in['category'] ?? ''),
        'postcode' => $str($in['postcode'] ?? ''),
        'name' => $str($in['name'] ?? ''),
        'email' => $str($in['email'] ?? ''),
        'phone' => $str($in['phone'] ?? ''),
        'message' => $str($in['message'] ?? ''),
        'consentQuote' => ($in['consentQuote'] ?? false) === true,
        'consentMarketing' => ($in['consentMarketing'] ?? false) === true,
        'idempotencyKey' => $str($in['idempotencyKey'] ?? ''),
    ];
    if (!in_array($clean['category'], (array) $config['categories'], true)) {
        $errors['category'] = 'invalid';
    }
    if (!preg_match('/^(?:0[1-9]|[1-8]\d|9[0-5]|97)\d{3}$|^20\d{3}$/', $clean['postcode'])) {
        $errors['postcode'] = 'invalid';
    }
    $nameLen = mb_strlen($clean['name']);
    if ($nameLen < 2 || $nameLen > 80 || preg_match('/[\p{C}<>]/u', $clean['name'])) {
        $errors['name'] = 'invalid';
    }
    if (strlen($clean['email']) > 120 || !filter_var($clean['email'], FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'invalid';
    }
    if ($clean['phone'] !== '' && !preg_match('/^\+?[0-9 ().-]{6,20}$/', $clean['phone'])) {
        $errors['phone'] = 'invalid';
    }
    if (mb_strlen($clean['message']) > 1000 || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', $clean['message'])) {
        $errors['message'] = 'invalid';
    }
    if (!$clean['consentQuote']) {
        $errors['consentQuote'] = 'required';
    }
    if (!preg_match('/^[A-Za-z0-9-]{16,64}$/', $clean['idempotencyKey'])) {
        $errors['idempotencyKey'] = 'invalid';
    }
    return [$clean, $errors];
}

/* ===================================================================== verzoekafhandeling */
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') !== __FILE__ && PHP_SAPI !== 'cli-server') {
    return; // geladen als bibliotheek (tests)
}

$config = cf_config();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && !in_array($origin, (array) $config['allowed_origins'], true)) {
    cf_respond(403, ['ok' => false, 'code' => 'origin']);
}

if ($method === 'GET') {
    $a = cf_availability($config);
    $out = ['ok' => true, 'accepting' => $a['accepting'], 'mode' => $a['mode']];
    if ($a['accepting']) {
        $out['token'] = cf_token($config);
        $out['minSeconds'] = (int) $config['min_form_seconds'];
    }
    cf_respond(200, $out);
}

if ($method !== 'POST') {
    header('Allow: GET, POST');
    cf_respond(405, ['ok' => false, 'code' => 'method']);
}

$availability = cf_availability($config);
if (!$availability['accepting']) {
    cf_respond(503, ['ok' => false, 'code' => 'disabled']);
}

if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    cf_respond(415, ['ok' => false, 'code' => 'content_type']);
}
$raw = file_get_contents('php://input', false, null, 0, CF_MAX_BODY + 1);
if ($raw === false || strlen($raw) > CF_MAX_BODY) {
    cf_respond(413, ['ok' => false, 'code' => 'too_large']);
}
$input = json_decode($raw, true);
if (!is_array($input)) {
    cf_respond(400, ['ok' => false, 'code' => 'json']);
}

// Honeypot en tijdstoken: generieke weigering, geen schijnsucces.
if (($input['website'] ?? '') !== '' || !cf_token_valid($config, $input['token'] ?? null)) {
    cf_respond(422, ['ok' => false, 'code' => 'token']);
}

[$lead, $errors] = cf_validate($input, $config);
if ($errors) {
    cf_respond(422, ['ok' => false, 'code' => 'invalid', 'fields' => $errors]);
}

try {
    // Rate limit per (gehasht) IP-adres.
    $limit = (int) $config['rate_limit_per_hour'];
    $clientHash = cf_client_hash($config);
    $allowed = cf_with_store($config, 'ratelimit.json', static function (array $data) use ($clientHash, $limit) {
        $now = time();
        foreach ($data as $k => $times) {
            $data[$k] = array_values(array_filter((array) $times, static fn($t) => $t > $now - 3600));
            if (!$data[$k]) {
                unset($data[$k]);
            }
        }
        $count = count($data[$clientHash] ?? []);
        if ($count >= $limit) {
            return [false, $data];
        }
        $data[$clientHash][] = $now;
        return [true, $data];
    });
    if (!$allowed) {
        cf_respond(429, ['ok' => false, 'code' => 'rate_limited']);
    }

    // Idempotentie: dezelfde sleutel binnen 24 uur → dezelfde referentie, niets opnieuw versturen.
    $keyHash = hash_hmac('sha256', 'idem|' . $lead['idempotencyKey'], (string) $config['secret']);
    $isTest = $availability['mode'] === 'test';
    $reference = ($isTest ? 'CF-TEST-' : 'CF-') . gmdate('Ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));
    $existing = cf_with_store($config, 'idempotency.json', static function (array $data) use ($keyHash, $reference) {
        $now = time();
        $data = array_filter($data, static fn($e) => ($e['ts'] ?? 0) > $now - 86400);
        if (isset($data[$keyHash])) {
            return [$data[$keyHash], $data];
        }
        $data[$keyHash] = ['ref' => $reference, 'ts' => $now, 'status' => 'pending'];
        return [null, $data];
    });
    if ($existing !== null) {
        cf_respond(200, ['ok' => true, 'duplicate' => true, 'reference' => $existing['ref'], 'test' => str_starts_with((string) $existing['ref'], 'CF-TEST-'), 'sent' => false]);
    }

    $record = ['ref' => $reference, 'ts' => gmdate('c'), 'mode' => $availability['mode'], 'category' => $lead['category'], 'dept' => substr($lead['postcode'], 0, 2), 'marketing' => $lead['consentMarketing']];

    if ($isTest) {
        cf_append_record($config, $record + ['status' => 'test_not_sent']);
        cf_respond(200, ['ok' => true, 'test' => true, 'sent' => false, 'reference' => $reference]);
    }

    $adapter = cf_partner($config);
    $result = $adapter ? $adapter->send($lead, (int) $config['partner_timeout_seconds']) : ['status' => 'error'];
    $status = in_array($result['status'] ?? '', ['accepted', 'rejected', 'timeout', 'error'], true) ? $result['status'] : 'error';
    cf_append_record($config, $record + ['status' => $status]);
    cf_with_store($config, 'idempotency.json', static function (array $data) use ($keyHash, $status) {
        if (isset($data[$keyHash])) {
            $data[$keyHash]['status'] = $status;
        }
        return [null, $data];
    });

    match ($status) {
        'accepted' => cf_respond(200, ['ok' => true, 'test' => false, 'sent' => true, 'reference' => $reference]),
        'rejected' => cf_respond(502, ['ok' => false, 'code' => 'rejected', 'reference' => $reference]),
        'timeout' => cf_respond(504, ['ok' => false, 'code' => 'timeout', 'reference' => $reference]),
        default => cf_respond(502, ['ok' => false, 'code' => 'error', 'reference' => $reference]),
    };
} catch (Throwable $e) {
    error_log('CalcuBati lead: ' . get_class($e)); // geen persoonsgegevens
    cf_respond(500, ['ok' => false, 'code' => 'server']);
}
