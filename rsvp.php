<?php
declare(strict_types=1);

const RSVP_TO = '';   // E-mail que receberá as confirmações.
const RSVP_FROM = ''; // Caixa de e-mail do domínio hospedado.
const RSVP_CLOSES_AT = '2027-02-26 00:00:00';

function respondToRsvp(int $status, string $message): void
{
    $ok = $status >= 200 && $status < 300;
    http_response_code($status);
    header('Cache-Control: no-store');

    if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
        exit;
    }

    header('Content-Type: text/html; charset=UTF-8');
    $heading = $ok ? 'Presença confirmada' : 'Confirmação de presença';
    $safeMessage = htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    echo <<<HTML
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{$heading} | Chá de bebê do Arthur</title>
  <link rel="stylesheet" href="css/styles.css">
  <link rel="stylesheet" href="css/convite.css">
</head>
<body class="invitation-page">
  <main class="rsvp-result">
    <div class="event-card">
      <h1>{$heading}</h1>
      <p>{$safeMessage}</p>
      <a class="event-link" href="convite.html#rsvp">Voltar ao convite</a>
    </div>
  </main>
</body>
</html>
HTML;
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respondToRsvp(405, 'Use o formulário do convite para confirmar sua presença.');
}

$timeZone = new DateTimeZone('America/Sao_Paulo');
$closingTime = new DateTimeImmutable(RSVP_CLOSES_AT, $timeZone);
if (new DateTimeImmutable('now', $timeZone) >= $closingTime) {
    respondToRsvp(410, 'O prazo para confirmar a presença terminou em 25 de fevereiro.');
}

if (($_POST['website'] ?? '') !== '') {
    respondToRsvp(422, 'Não foi possível validar o formulário. Reabra o convite e tente novamente.');
}

$nameField = $_POST['nome'] ?? '';
$name = is_string($nameField) ? trim($nameField) : '';
if (strlen($name) > 400 || !preg_match('/\A[^\p{C}]{2,100}\z/u', $name) || !preg_match('/\p{L}/u', $name)) {
    respondToRsvp(422, 'Preencha seu nome completo usando entre 2 e 100 caracteres.');
}

if (($_POST['certeza'] ?? '') !== 'sim') {
    respondToRsvp(422, 'Marque a opção de certeza para confirmar sua presença.');
}

$phoneField = $_POST['telefone'] ?? '';
$phone = is_string($phoneField) ? trim($phoneField) : '';
if (strlen($phone) > 30 || !preg_match('/\A(?:\+?55[ -]?)?(?:\(([1-9]{2})\)|([1-9]{2}))\s?([2-5][0-9]{3}|9[0-9]{4})-?([0-9]{4})\z/', $phone, $parts)) {
    respondToRsvp(422, 'Informe um telefone fixo ou celular válido com DDD.');
}
$areaCode = $parts[1] !== '' ? $parts[1] : $parts[2];
$phone = "({$areaCode}) {$parts[3]}-{$parts[4]}";

$noteField = $_POST['mensagem'] ?? '';
if (!is_string($noteField) || strlen($noteField) > 5000) {
    respondToRsvp(422, 'Use até 1000 caracteres na mensagem.');
}
$note = str_replace(["\r\n", "\r"], "\n", $noteField);
if (!preg_match('/\A.{0,1000}\z/us', $note) || preg_match('/\p{Cc}/u', str_replace(["\n", "\t"], '', $note))) {
    respondToRsvp(422, 'Use até 1000 caracteres de texto na mensagem.');
}

$recipient = getenv('RSVP_TO') ?: RSVP_TO;
$sender = getenv('RSVP_FROM') ?: RSVP_FROM;
if (!filter_var($recipient, FILTER_VALIDATE_EMAIL) || !filter_var($sender, FILTER_VALIDATE_EMAIL)) {
    error_log('RSVP: configure endereços válidos de remetente e destinatário.');
    respondToRsvp(503, 'O envio está indisponível no momento. Tente novamente mais tarde.');
}

$subject = 'RSVP - Cha de bebe do Arthur';
$message = "Nova confirmação de presença\r\n\r\nNome: {$name}\r\nTelefone: {$phone}\r\n"
    . "Presença confirmada: sim\r\nEvento: 07/03/2027 às 13h\r\n";
if (trim($note) !== '') {
    $message .= "\r\nMensagem do convidado:\r\n" . str_replace("\n", "\r\n", trim($note)) . "\r\n";
}
$headers = [
    'From' => "Convite do Arthur <{$sender}>",
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'quoted-printable',
];

if (!function_exists('mail') || !@mail($recipient, $subject, quoted_printable_encode($message), $headers)) {
    error_log('RSVP: o servidor não aceitou a mensagem.');
    respondToRsvp(503, 'Não foi possível enviar sua confirmação agora. Tente novamente mais tarde.');
}

respondToRsvp(200, 'Sua confirmação foi enviada. Até o chá de bebê do Arthur!');
