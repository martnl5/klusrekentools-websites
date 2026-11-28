<?php
/**
 * CalcuBati — privéconfiguratie voor /api/lead.php.
 * Plaats dit bestand BUITEN de webroot:  <map boven public_html>/private/calcubati-lead.config.php (build.mjs vult de origin in)
 * (lead.php zoekt standaard op dirname(__DIR__, 2) . '/private/...').
 *
 * Standaard staat alles UIT. Zet 'mode' alleen op 'test' om lokaal of op de server te controleren;
 * in testmodus wordt niets naar een partner of per e-mail verzonden.
 * 'live' werkt pas als er een partneradapter is geïnstalleerd in private/calcubati-partners/<Klasse>.php
 * die CalcuBatiPartnerAdapter implementeert (er wordt GEEN adapter meegeleverd: er is geen bevestigde partner).
 */
return [
    'mode' => 'off',                    // 'off' | 'test' | 'live'
    'secret' => 'VERVANG-DOOR-EEN-LANGE-WILLEKEURIGE-WAARDE', // >= 32 tekens; zonder echte waarde blijft alles uit
    'data_dir' => __DIR__ . '/calcubati-data',              // rate limit, idempotentie, minimale aanvraaglog
    'allowed_origins' => ['__ORIGIN__'],
    'categories' => [
        'carrelage', 'salle-de-bain', 'peinture', 'beton', 'maconnerie', 'terrasse', 'sols',
        'pompe-a-chaleur', 'solaire', 'isolation', 'fenetres',
    ],
    'rate_limit_per_hour' => 5,
    'min_form_seconds' => 3,
    'partner' => null,                  // klassenaam van één adapter; nooit meerdere partners per aanvraag
    'partner_timeout_seconds' => 8,
];
