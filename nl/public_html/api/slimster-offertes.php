<?php
declare(strict_types=1);

function offerte_catalog(): array { return require __DIR__.'/slimster-catalogus.php'; }

function offerte_active(array $field, array $answers, array $fields, array $visited=[]): bool {
    if (!empty($field['neverActive'])) return false;
    $condition=$field['condition'];
    if (!$condition) return true;
    $parent=$condition['field'];
    if (isset($visited[$parent])) return false;
    $visited[$parent]=true;
    $definition=null;
    foreach ($fields as $candidate) if ($candidate['name']===$parent) $definition=$candidate;
    if (!$definition || !offerte_active($definition,$answers,$fields,$visited)) return false;
    $value=$answers[$parent] ?? [];
    if (!is_array($value)) $value=[$value];
    return (bool)array_intersect($condition['values'],array_filter($value,'is_string'));
}

function offerte_validate(array $data, array $definition): array {
    $errors=[];$values=[];
    $limits=['givenName'=>80,'familyName'=>120,'postcode'=>7,'houseNumber'=>6,'street'=>160,'city'=>100,'email'=>254,'phone'=>24];
    foreach($limits as $field=>$limit){
        $value=$data[$field] ?? null;
        if(!is_string($value)||trim($value)===''||strlen($value)>$limit||preg_match('/[\x00-\x1f\x7f]/',$value)||!preg_match('//u',$value)){$errors[$field]='Vul dit veld geldig in.';$values[$field]='';}
        else $values[$field]=trim($value);
    }
    if(!preg_match('/^[1-9][0-9]{3} ?[A-Z]{2}$/',strtoupper($values['postcode'])))$errors['postcode']='Vul een geldige Nederlandse postcode in.';
    if(!preg_match('/^[1-9][0-9]{0,5}$/',$values['houseNumber']))$errors['houseNumber']='Vul alleen je huisnummer in.';
    if(!filter_var($values['email'],FILTER_VALIDATE_EMAIL))$errors['email']='Vul een geldig e-mailadres in.';
    $phone=preg_replace('/[ ()-]/','',$values['phone']);
    if(!preg_match('/^(?:0[1-9][0-9]{8}|\+31[1-9][0-9]{8})$/',$phone))$errors['phone']='Vul een Nederlands telefoonnummer in.';
    $addition=$data['houseNumberAddition'] ?? '';
    if(!is_string($addition)||strlen($addition)>16||!preg_match('/^[a-zA-Z0-9 \/-]*$/',$addition))$errors['houseNumberAddition']='Controleer de huisnummertoevoeging.';
    $comments=$data['comments'] ?? '';
    if(!is_string($comments)||strlen($comments)>20000||!preg_match('//u',$comments)||preg_match_all('/./us',$comments)>5000||preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$comments))$errors['comments']='Houd je toelichting onder 5000 tekens.';
    $gender=$data['gender'] ?? '';
    if(!is_string($gender)||!in_array($gender,['','m','f','o'],true))$errors['gender']='Controleer je aanhef.';
    $extra=$data['extraPhone'] ?? '';
    if(!is_string($extra))$errors['extraPhone']='Controleer het extra telefoonnummer.';
    else{$extra=preg_replace('/[ ()-]/','',$extra);if($extra!==''&&!preg_match('/^(?:0[1-9][0-9]{8}|\+[1-9][0-9]{7,14})$/',$extra))$errors['extraPhone']='Controleer het extra telefoonnummer.';}
    if(($data['consentGiven'] ?? null)!==true)$errors['consentGiven']='Geef toestemming voor het doorsturen van je aanvraag.';
    if(($data['website'] ?? null)!=='')$errors['website']='Aanvraag niet toegestaan.';
    $answers=$data['answers'] ?? null;$project=[];
    if(!is_array($answers)||array_is_list($answers))$errors['answers']='Controleer je keuzes.';
    else{
        $names=array_column($definition['fields'],'name');
        if(array_diff(array_keys($answers),$names))$errors['answers']='Onbekend aanvraagveld.';
        foreach($definition['fields'] as $field){
            if(!offerte_active($field,$answers,$definition['fields']))continue;
            $name=$field['name'];$value=$answers[$name] ?? null;
            $required=$field['required'] || ($field['condition'] && $field['conditionalRequired']);
            if($value===null||$value===''||$value===[]||(is_string($value)&&trim($value)==='')){if($required)$errors[$name]='Vul dit veld in of maak een keuze.';continue;}
            if($field['options']){
                $ids=array_column($field['options'],'id');$multi=in_array($field['type'],['multipleChoice','upsell'],true);
                $list=$multi?$value:[$value];
                if(!is_array($list)||!array_is_list($list)||count($list)>count($ids)){$errors[$name]='Controleer je keuzes.';continue;}
                foreach($list as $id)if(!is_string($id)||!in_array($id,$ids,true))$errors[$name]='Maak een geldige keuze.';
                if(!isset($errors[$name]))$project[$name]=$multi?array_map(static fn($id)=>['id'=>(int)$id],array_values(array_unique($list))):['id'=>(int)$value];
            }elseif(in_array($field['type'],['integer','meter'],true)){
                if(!is_string($value)||strlen($value)>16||!preg_match('/^\d+(?:[.,]\d{1,2})?$/',$value)){$errors[$name]='Vul een geldig positief getal in.';continue;}
                $number=(float)str_replace(',','.',$value);$rules=$field['rules'];$range=$rules['range'] ?? $rules['float-range'] ?? [1,99999];
                if($number<$range[0]||$number>$range[1]||($field['type']==='integer'&&floor($number)!==$number)){$errors[$name]='Controleer het ingevulde aantal.';continue;}
                // De officiele builder verzendt meter-velden in honderdsten.
                $project[$name]=$field['type']==='meter'?(int)round($number*100):(int)$number;
            }else{
                if(!is_string($value)||strlen($value)>500||!preg_match('//u',$value)||preg_match('/[\x00-\x1f\x7f]/',$value)){$errors[$name]='Vul dit veld geldig in.';continue;}
                $project[$name]=trim($value);
            }
        }
    }
    if($errors)return [$errors,null];
    // Slimster gebruikt PatioRoof ook voor tuinhuizen. Benoem de klus altijd.
    if (($definition['path'] ?? '') === 'tuinhuis-berekenen' && $definition['product'] === 'PatioRoof') {
        $comments = trim("Tuinhuis leveren en plaatsen.\n" . trim($comments));
        if (preg_match_all('/./us', $comments) > 5000) return [['comments'=>'Maak de toelichting iets korter.'], null];
    }
    return [[],array_merge([
        'discr'=>$definition['product'],'given_name'=>$values['givenName'],'family_name'=>$values['familyName'],
        'address'=>['country'=>'NL','postal_code'=>preg_replace('/^(\d{4}) ?([A-Z]{2})$/','$1 $2',strtoupper($values['postcode'])),'house_number'=>$values['houseNumber'],...(trim($addition)!==''?['house_number_addition'=>trim($addition)]:[]),'street'=>$values['street'],'city'=>$values['city']],
        'email'=>$values['email'],'phone_number'=>$phone,
        ...($extra!==''?['additional_phone_number'=>$extra]:[]),...($gender!==''?['gender'=>$gender]:[]),...(trim($comments)!==''?['comments'=>trim($comments)]:[])
    ],$project)];
}

function offerte_config(): array {
    $file = dirname(__DIR__, 2) . '/private/slimster-config.php';
    $private = is_file($file) ? require $file : [];
    return array_merge([
        'enabled' => getenv('SLIMSTER_ENABLED') === '1',
        'mode' => getenv('SLIMSTER_MODE') ?: 'sandbox',
        'partner_id' => getenv('SLIMSTER_PARTNER_ID') ?: '',
        'origin' => 'https://klusrekentools.nl',
    ], is_array($private) ? $private : []);
}

function offerte_failure(int $status, string $code, array $extra = []): array {
    return [$status, array_merge(['success'=>false, 'code'=>$code], $extra)];
}

function offerte_rate_allow(string $directory, string $key, int $now = 0): bool {
    $now = $now ?: time();
    if (!preg_match('/^[a-f0-9]{64}$/', $key)) return false;
    if (!is_dir($directory) && !@mkdir($directory, 0755, true) && !is_dir($directory)) return false;
    foreach (glob($directory . '/*.json') ?: [] as $expired) {
        if (preg_match('/^[a-f0-9]{64}\.json$/', basename($expired)) && !is_link($expired) && is_file($expired) && filemtime($expired) < $now - 900) @unlink($expired);
    }
    // Een kwartierbucket begrenst opslag; er worden geen IP-adressen opgeslagen.
    $bucket = (string)intdiv($now, 900);
    $file = $directory . '/' . $key . '.json';
    $handle = @fopen($file, 'c+');
    if (!$handle) return false;
    @chmod($file, 0600);
    if (!flock($handle, LOCK_EX)) { fclose($handle); return false; }
    $stored = json_decode(stream_get_contents($handle), true);
    $count = is_array($stored) && ($stored['bucket'] ?? '') === $bucket ? (int)($stored['count'] ?? 0) : 0;
    $allowed = $count < 5;
    rewind($handle);
    ftruncate($handle, 0);
    fwrite($handle, json_encode(['bucket'=>$bucket, 'count'=>$count+1]));
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
    return $allowed;
}

function offerte_handle(string $method, array $headers, string $raw, array $cfg, array &$session, callable $send): array {
    $mode = $cfg['mode'] ?? 'sandbox';
    if (($cfg['enabled'] ?? false) !== true || !in_array($mode, ['sandbox','live'], true) || !preg_match('/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i', $cfg['partner_id'] ?? '')) return offerte_failure(503, 'unavailable');
    if ($method === 'GET') {
        if (isset($session['mode']) && $session['mode'] !== $mode) $session = [];
        $session['mode'] = $mode;
        if (!isset($session['csrf'])) $session['csrf'] = bin2hex(random_bytes(32));
        if (!isset($session['requestId'])) $session['requestId'] = bin2hex(random_bytes(16));
        return [200, ['success'=>true, 'mode'=>$mode, 'csrf'=>$session['csrf'], 'requestId'=>$session['requestId'], 'completed'=>isset($session['result']), 'fields'=>$cfg['offer']['fields'],'heading'=>$cfg['offer']['heading'],'intro'=>$cfg['offer']['intro'],'dienst'=>$cfg['offerSlug'],'consentVersion'=>'2026-11-07-offertes-1']];
    }
    if ($method !== 'POST') return offerte_failure(405, 'method_not_allowed');
    if (($session['mode'] ?? null) !== $mode) return offerte_failure(403, 'forbidden');
    if (($headers['origin'] ?? '') !== ($cfg['origin'] ?? 'https://klusrekentools.nl')) return offerte_failure(403, 'forbidden');
    if (strtolower(trim(explode(';', $headers['content-type'] ?? '')[0])) !== 'application/json') return offerte_failure(415, 'json_required');
    if (strlen($raw) > 32000) return offerte_failure(413, 'too_large');
    try { $data = json_decode($raw, true, 32, JSON_THROW_ON_ERROR); }
    catch (Throwable $e) { return offerte_failure(400, 'invalid_json'); }
    if (!is_array($data) || array_is_list($data)) return offerte_failure(400, 'invalid_json');
    foreach (['csrf','requestId'] as $field) {
        if (!is_string($data[$field] ?? null) || !isset($session[$field]) || !hash_equals($session[$field], $data[$field])) return offerte_failure(403, 'forbidden');
    }
    [$errors, $payload] = offerte_validate($data, $cfg['offer']);
    if ($errors) return offerte_failure(422, 'validation', ['errors'=>$errors]);
    $requestHash = hash_hmac('sha256', json_encode($payload), $session['csrf']);
    if (isset($session['result'])) return hash_equals($session['requestHash'] ?? '', $requestHash) ? $session['result'] : offerte_failure(409, 'request_reused');
    if (isset($session['lastAttempt']) && time() - $session['lastAttempt'] < 60) return offerte_failure(429, 'rate_limited');
    $session['lastAttempt'] = time();
    $session['requestHash'] = $requestHash;
    // Geen persoonsgegevens in de sessie. Een onzekere uitkomst nooit automatisch herhalen.
    $session['result'] = offerte_failure(502, 'status_unknown');
    try { $upstream = $send($payload); }
    catch (Throwable $e) { return $session['result']; }
    if (($upstream['local_limited'] ?? false) === true) {
        // Deze poging is niet naar Slimster verstuurd; een latere poging mag opnieuw.
        unset($session['result'], $session['requestHash'], $session['lastAttempt']);
        return offerte_failure(429, 'rate_limited');
    }
    try { $decoded = json_decode($upstream['body'] ?? '', false, 32, JSON_THROW_ON_ERROR); }
    catch (Throwable $e) { return $session['result']; }
    $status = $upstream['status'] ?? 0;
    if (in_array($status, [400,422], true) && is_object($decoded) && isset($decoded->errors) && is_object($decoded->errors)) {
        $map = ['given_name'=>'givenName','family_name'=>'familyName','email'=>'email','phone_number'=>'phone','additional_phone_number'=>'extraPhone','gender'=>'gender','comments'=>'comments','request_type'=>'requestType','brand'=>'brand','additional_interest_products'=>'additionalInterests','build_type'=>'buildType','type'=>'heatPumpType','full_type'=>'fullType','house_ownership'=>'houseOwnership','address.postal_code'=>'postcode','address.house_number'=>'houseNumber','address.house_number_addition'=>'houseNumberAddition','address.street'=>'street','address.city'=>'city'];
        foreach ($cfg['offer']['fields'] as $field) $map[$field['name']] = $field['name'];
        $fieldErrors = [];
        foreach ($map as $external=>$field) if (property_exists($decoded->errors,$external)) $fieldErrors[$field] = 'Slimster accepteert deze invoer niet. Controleer dit veld.';
        unset($session['result'], $session['requestHash'], $session['lastAttempt']);
        return offerte_failure(422, 'validation', ['errors'=>$fieldErrors]);
    }
    if ($mode === 'sandbox' && $status === 200 && is_array($decoded)) {
        $session['result'] = [200, ['success'=>true, 'mode'=>'sandbox', 'matchedCount'=>count($decoded)]];
    } elseif ($mode === 'live' && $status>=200 && $status<300 && is_object($decoded) && !isset($decoded->error) && !isset($decoded->errors) && (!isset($decoded->success) || $decoded->success===true) && (isset($decoded->id) && ((is_int($decoded->id) && $decoded->id>0) || (is_string($decoded->id) && preg_match('/^[A-Za-z0-9_-]{1,120}$/',$decoded->id))))) {
        // Slimsters meegeleverde formulier gebruikt het id uit het succesantwoord.
        $session['result'] = [200, ['success'=>true, 'mode'=>'live']];
    }
    return $session['result'];
}

function offerte_send(array $cfg, array $payload): array {
    if (!function_exists('curl_init')) return ['status'=>0, 'body'=>''];
    $route = $cfg['mode'] === 'live' ? 'lead' : 'match';
    $curl = curl_init('https://mijn.slimster.nl/api/partner/' . $cfg['partner_id'] . '/' . $route);
    $body = '';
    curl_setopt_array($curl, [
        CURLOPT_POST=>true,
        CURLOPT_HTTPHEADER=>['Accept: application/json', 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS=>json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
        CURLOPT_FOLLOWLOCATION=>false,
        CURLOPT_CONNECTTIMEOUT=>5,
        CURLOPT_TIMEOUT=>15,
        CURLOPT_SSL_VERIFYPEER=>true,
        CURLOPT_SSL_VERIFYHOST=>2,
        CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,
        CURLOPT_WRITEFUNCTION=>static function ($handle, string $chunk) use (&$body): int {
            if (strlen($body) + strlen($chunk) > 1048576) return 0;
            $body .= $chunk;
            return strlen($chunk);
        },
    ]);
    $ok = curl_exec($curl);
    $status = $ok === false ? 0 : (int)curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    unset($curl);
    return ['status'=>$status, 'body'=>$body];
}

function offerte_run(): void {
    ini_set('display_errors','0');
    header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store, private');header('X-Content-Type-Options: nosniff');header('Vary: Origin');
    try{
        $slug=$_GET['dienst'] ?? ''; $catalog=offerte_catalog();
        if(!is_string($slug)||!isset($catalog[$slug])){http_response_code(404);echo '{"success":false,"code":"unknown_service"}';return;}
        session_name('krt_slimster');session_start(['use_strict_mode'=>1,'cookie_httponly'=>true,'cookie_secure'=>PHP_SAPI!=='cli-server','cookie_samesite'=>'Strict','cookie_path'=>'/api/','gc_maxlifetime'=>1800]);
        $cfg=offerte_config();$cfg['offer']=$catalog[$slug];$cfg['offerSlug']=$slug;
        if(!isset($_SESSION['offertes'][$slug]))$_SESSION['offertes'][$slug]=[];
        [$status,$body]=offerte_handle($_SERVER['REQUEST_METHOD'],['origin'=>$_SERVER['HTTP_ORIGIN'] ?? '','content-type'=>$_SERVER['CONTENT_TYPE'] ?? ''],file_get_contents('php://input',false,null,0,32001),$cfg,$_SESSION['offertes'][$slug],static function(array $payload)use($cfg):array{
            $key=hash('sha256',($_SERVER['REMOTE_ADDR'] ?? '').($cfg['partner_id'] ?? ''));
            if(!offerte_rate_allow(dirname(__DIR__,2).'/private/slimster-rate',$key))return ['local_limited'=>true];
            return offerte_send($cfg,$payload);
        });session_write_close();
    }catch(Throwable $e){$status=503;$body=['success'=>false,'code'=>'unavailable'];}
    if($status===405)header('Allow: GET, POST');if($status===429)header('Retry-After: 60');
    http_response_code($status);echo json_encode($body,JSON_UNESCAPED_UNICODE);
}
if(PHP_SAPI!=='cli'&&realpath($_SERVER['SCRIPT_FILENAME'] ?? '')===__FILE__)offerte_run();
