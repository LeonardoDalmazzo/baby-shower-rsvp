<?php
declare(strict_types=1);

header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
if (empty($_SERVER['REMOTE_USER'])) {
    http_response_code(403);
    exit('Acesso restrito ao organizador.');
}
require_once dirname(__DIR__) . '/lista-rsvp.php';

function escaped(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

session_name('arthur_organizador');
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Strict',
    'cookie_secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'use_strict_mode' => 1, 'cookie_path' => dirname($_SERVER['SCRIPT_NAME']) . '/']);
header('Cache-Control: no-store');
$_SESSION['token'] = $_SESSION['token'] ?? bin2hex(random_bytes(32));
$archived = ($_GET['lista'] ?? '') === 'arquivadas';
$notice = $_SESSION['aviso'] ?? '';
unset($_SESSION['aviso']);

try {
    $db = openGuestList();
    $db->exec('CREATE TABLE IF NOT EXISTS arquivo (confirmacao_id INTEGER PRIMARY KEY)');
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $token = $_POST['token'] ?? null;
        if (!is_string($token) || !hash_equals($_SESSION['token'], $token)) {
            http_response_code(403);
            exit('Atualize o painel antes de continuar.');
        }
        $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $action = $_POST['acao'] ?? '';
        if (!$id || !in_array($action, ['arquivar', 'restaurar'], true)) {
            http_response_code(400);
            exit('Ação inválida.');
        }
        $restore = $action === 'restaurar';
        $sql = $restore ? 'DELETE FROM arquivo WHERE confirmacao_id = ?'
            : 'INSERT OR IGNORE INTO arquivo SELECT id FROM confirmacoes WHERE id = ?';
        $change = $db->prepare($sql);
        $change->execute([$id]);
        $_SESSION['aviso'] = $change->rowCount() === 0 ? 'A lista já está atualizada.'
            : ($restore ? 'Confirmação restaurada.' : 'Confirmação arquivada.');
        header('Location: ' . ($restore ? '?lista=arquivadas' : '?lista=ativas'), true, 303);
        exit;
    }

    $db->beginTransaction();
    $counts = $db->query('SELECT COUNT(*) AS total, COUNT(a.confirmacao_id) AS arquivadas
        FROM confirmacoes c LEFT JOIN arquivo a ON c.id = a.confirmacao_id')->fetch(PDO::FETCH_ASSOC);
    $query = 'SELECT c.* FROM confirmacoes c LEFT JOIN arquivo a ON c.id = a.confirmacao_id
        WHERE a.confirmacao_id IS ' . ($archived ? 'NOT NULL' : 'NULL') . ' ORDER BY c.id DESC';
    $guests = $db->query($query)->fetchAll(PDO::FETCH_ASSOC);
    $db->commit();
} catch (Throwable $error) {
    http_response_code(503);
    exit('A lista está temporariamente indisponível. Tente novamente.');
}
?>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $archived ? 'Arquivadas' : 'Confirmações' ?> | Chá do Arthur</title>
  <link rel="stylesheet" href="../css/styles.css">
  <link rel="stylesheet" href="../css/convite.css">
  <link rel="stylesheet" href="painel.css">
  <script src="painel.js" defer></script>
</head>
<body class="invitation-page manager">
  <main class="board">
    <header class="mast">
      <p>Chá de bebê do Arthur</p>
      <h1>Lista de confirmados</h1>
      <span><?= (int)$counts['total'] ?> <?= (int)$counts['total'] === 1 ? 'presença confirmada' : 'presenças confirmadas' ?></span>
    </header>
    <nav class="folders" aria-label="Filtrar confirmações">
      <a href="?lista=ativas" <?= !$archived ? 'aria-current="page"' : '' ?>>Ativas <b><?= $counts['total'] - $counts['arquivadas'] ?></b></a>
      <a href="?lista=arquivadas" <?= $archived ? 'aria-current="page"' : '' ?>>Arquivadas <b><?= (int)$counts['arquivadas'] ?></b></a>
    </nav>
    <?php if ($notice !== ''): ?><p class="notice" role="status"><?= escaped($notice) ?></p><?php endif; ?>
    <?php if (!$guests): ?>
      <p class="empty"><?= $archived ? 'Nenhuma confirmação arquivada.' : 'Nenhuma confirmação na lista de ativas.' ?></p>
    <?php endif; ?>
    <div class="notes">
    <?php foreach ($guests as $guest): ?>
      <article class="note">
        <h2><?= escaped($guest['nome']) ?></h2>
        <p class="phone"><?= escaped($guest['telefone']) ?></p>
        <?php if ($guest['mensagem'] !== ''): ?><p class="message"><?= escaped($guest['mensagem']) ?></p><?php endif; ?>
        <footer>
          <small>Confirmado em<br><time datetime="<?= escaped($guest['confirmado_em']) ?>"><?= escaped((new DateTimeImmutable($guest['confirmado_em']))->format('d/m/Y · H:i')) ?></time></small>
          <form method="post">
            <input type="hidden" name="id" value="<?= (int)$guest['id'] ?>">
            <input type="hidden" name="token" value="<?= escaped($_SESSION['token']) ?>">
            <button name="acao" value="<?= $archived ? 'restaurar' : 'arquivar' ?>"><?= $archived ? 'Desarquivar' : 'Arquivar' ?><span class="sr-only"> confirmação de <?= escaped($guest['nome']) ?></span></button>
          </form>
        </footer>
      </article>
    <?php endforeach; ?>
    </div>
  </main>
</body>
</html>
