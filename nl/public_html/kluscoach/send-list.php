<?php
// send-list.php - Verstuur de kluscoach checklist via e-mail
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Functie om e-mail te versturen met nette opmaak
function sendChecklistEmail($email, $items) {
    // Onderwerp van de e-mail
    $subject = "Je Kluscoach Checklist - Zekerheid tot op de millimeter 🛡️";

    // Headers voor HTML e-mail
    $headers = [
        'MIME-Version: 1.0',
        'Content-type: text/html; charset=UTF-8',
        'From: Kluscoach <no-reply@klusrekentools.nl>',
        'Reply-To: no-reply@klusrekentools.nl',
        'X-Mailer: PHP/' . phpversion()
    ];

    // HTML e-mail template met branding
    $message = "
    <!DOCTYPE html>
    <html lang='nl'>
    <head>
        <meta charset='UTF-8'>
        <meta name='viewport' content='width=device-width, initial-scale=1.0'>
        <title>Je Kluscoach Checklist</title>
    </head>
    <body style='font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;'>
        <div style='background: linear-gradient(135deg, #0F1115 0%, #1A1D23 100%); color: #FFB800; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;'>
            <h1 style='margin: 0; font-size: 28px;'>🛡️ KLUSCOACH</h1>
            <p style='margin: 10px 0 0; font-size: 18px; color: #E2E8F0;'>Zekerheid tot op de millimeter</p>
        </div>

        <div style='background-color: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px;'>
            <h2 style='color: #0F1115; margin-top: 0;'>Je Persoonlijke Checklist</h2>

            <p>Beste klusser,</p>

            <p>Bedankt voor het gebruik van de AI-Kluscoach! Hier is je persoonlijke lijst met items die je nog nodig hebt voor je project:</p>

            <div style='background-color: #f1f5f9; padding: 20px; border-radius: 8px; margin: 25px 0;'>
                <h3 style='color: #0F1115; margin-top: 0;'>📋 Resterende Items:</h3>
                <ul style='padding-left: 20px;'>";

    // Voeg elk item toe aan de lijst
    foreach ($items as $item) {
        $message .= "<li style='margin-bottom: 8px; padding: 5px 0; border-bottom: 1px solid #e2e8f0;'>" . htmlspecialchars($item) . "</li>";
    }

    $message .= "
                </ul>
            </div>

            <p style='background-color: #FFB800; color: #0F1115; padding: 15px; border-radius: 8px; text-align: center; font-weight: bold;'>
                Tip: Bewaar deze e-mail voor tijdens je bezoek aan de bouwmarkt!
            </p>

            <div style='margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center;'>
                <p style='margin: 0; color: #64748b; font-size: 14px;'>
                    Met vriendelijke groet,<br>
                    <strong>De AI-Kluscoach Team</strong>
                </p>
                <p style='margin: 15px 0 0; color: #94a3b8; font-size: 12px;'>
                    Deze e-mail is automatisch gegenereerd door Klusrekentools.nl<br>
                    🛡️ Zekerheid tot op de millimeter
                </p>
            </div>
        </div>
    </body>
    </html>";

    // Verstuur de e-mail
    return mail($email, $subject, $message, implode("\r\n", $headers));
}

// Verwerk het POST verzoek
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Haal de JSON data op
    $input = json_decode(file_get_contents('php://input'), true);

    // Valideer de invoer
    if (!isset($input['email']) || !isset($input['items']) || !is_array($input['items'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Ongeldige invoer: e-mail en items array vereist']);
        exit;
    }

    $email = filter_var($input['email'], FILTER_VALIDATE_EMAIL);
    $items = $input['items'];

    // Controleer of e-mail geldig is
    if (!$email) {
        http_response_code(400);
        echo json_encode(['error' => 'Ongeldig e-mailadres']);
        exit;
    }

    // Controleer of er items zijn om te versturen
    if (empty($items)) {
        http_response_code(400);
        echo json_encode(['error' => 'Geen items om te versturen']);
        exit;
    }

    // Verstuur de e-mail
    if (sendChecklistEmail($email, $items)) {
        echo json_encode([
            'success' => true,
            'message' => 'Checklist succesvol verzonden naar ' . $email
        ]);
    } else {
        http_response_code(500);
        echo json_encode([
            'error' => 'Er is iets misgegaan bij het versturen van de e-mail',
            'details' => 'PHP mail() functie kon de e-mail niet verzenden'
        ]);
    }
} else {
    http_response_code(405);
    echo json_encode(['error' => 'Alleen POST requests zijn toegestaan']);
}
?>