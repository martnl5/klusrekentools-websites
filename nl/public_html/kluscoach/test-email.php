<?php
// Test script voor de e-mailfunctionaliteit
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Haal de testdata op
    $email = $_POST['email'] ?? 'test@example.com';
    $items = $_POST['items'] ?? ['Rolmaat', 'Waterpas', 'Schroevendraaier set'];

    // Include de send-list functie
    include 'send-list.php';

    // Roep de functie aan
    if (sendChecklistEmail($email, $items)) {
        echo "E-mail succesvol verzonden naar $email";
    } else {
        echo "Er is iets misgegaan bij het verzenden van de e-mail";
    }
} else {
?>
<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test E-mailfunctionaliteit</title>
    <link rel="stylesheet" href="style.css">
</head>
<body style="padding: 20px; background-color: #0F1115; color: #E2E8F0;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #1C1F26; padding: 30px; border-radius: 12px;">
        <h1 style="color: #FFB800; text-align: center;">📧 Test E-mailfunctionaliteit</h1>
        <p>Gebruik dit formulier om de e-mailfunctionaliteit van de Kluscoach te testen.</p>

        <form method="POST" style="margin-top: 30px;">
            <div style="margin-bottom: 20px;">
                <label for="email" style="display: block; margin-bottom: 8px;">E-mailadres:</label>
                <input type="email" id="email" name="email" value="test@example.com"
                       style="width: 100%; padding: 12px; background-color: #252A33; border: 2px solid #FFB800; border-radius: 8px; color: #E2E8F0;">
            </div>

            <div style="margin-bottom: 20px;">
                <label style="display: block; margin-bottom: 8px;">Testitems:</label>
                <ul style="list-style-type: none; padding: 0;">
                    <li style="margin-bottom: 10px;"><input type="checkbox" id="item1" name="items[]" value="Rolmaat" checked> <label for="item1">Rolmaat</label></li>
                    <li style="margin-bottom: 10px;"><input type="checkbox" id="item2" name="items[]" value="Waterpas" checked> <label for="item2">Waterpas</label></li>
                    <li style="margin-bottom: 10px;"><input type="checkbox" id="item3" name="items[]" value="Schroevendraaier set" checked> <label for="item3">Schroevendraaier set</label></li>
                </ul>
            </div>

            <button type="submit" style="background-color: #FFB800; color: #0F1115; border: none; padding: 15px 30px; font-size: 1.1rem; font-weight: bold; border-radius: 8px; cursor: pointer; width: 100%;">
                Verstuur Test E-mail
            </button>
        </form>
    </div>
</body>
</html>
<?php
}
?>