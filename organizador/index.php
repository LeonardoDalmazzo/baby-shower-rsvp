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

function organizerSigningKey(PDO $db): string
{
    $db->exec('CREATE TABLE IF NOT EXISTS chave_painel (id INTEGER PRIMARY KEY CHECK (id = 1), segredo TEXT NOT NULL)');
    $select = 'SELECT segredo FROM chave_painel WHERE id = 1';
    $key = $db->query($select)->fetchColumn();
    if ($key === false) {
        $insert = $db->prepare('INSERT OR IGNORE INTO chave_painel (id, segredo) VALUES (1, ?)');
        $insert->execute([bin2hex(random_bytes(32))]);
        $key = $db->query($select)->fetchColumn();
    }
    return $key;
}

function actionToken(string $key, string $action, int $id, int $expires): string
{
    return hash_hmac('sha256', implode("\n", [$_SERVER['REMOTE_USER'], $action, $id, $expires]), $key);
}

function ensureArchiveSchema(PDO $db): void
{
    $columns = 'PRAGMA table_info(arquivo)';
    if (in_array('apagada', $db->query($columns)->fetchAll(PDO::FETCH_COLUMN, 1), true)) {
        return;
    }

    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS arquivo (confirmacao_id INTEGER PRIMARY KEY)');
        // Outra requisição pode ter concluído a migração enquanto aguardávamos o bloqueio.
        if (!in_array('apagada', $db->query($columns)->fetchAll(PDO::FETCH_COLUMN, 1), true)) {
            $db->exec('ALTER TABLE arquivo ADD COLUMN apagada INTEGER NOT NULL DEFAULT 0 CHECK (apagada IN (0, 1))');
        }
        $db->exec('COMMIT');
    } catch (Throwable $error) {
        $db->exec('ROLLBACK');
        throw $error;
    }
}

function renderActionForm(string $action, string $label, array $guest, string $list, string $key, int $expires): void
{
    $id = (int)$guest['id'];
    ?>
    <form method="post" action="?lista=<?= $list ?>">
      <input type="hidden" name="id" value="<?= $id ?>">
      <input type="hidden" name="validade" value="<?= $expires ?>">
      <input type="hidden" name="token" value="<?= actionToken($key, $action, $id, $expires) ?>">
      <button name="acao" value="<?= $action ?>"><?= $label ?><span class="sr-only"> de <?= escaped($guest['nome']) ?></span></button>
    </form>
    <?php
}

$archived = ($_GET['lista'] ?? '') === 'arquivadas';
$list = $archived ? 'arquivadas' : 'ativas';
$notices = [
    'atualizada' => 'A lista já está atualizada.',
    'arquivada' => 'Confirmação arquivada.',
    'restaurada' => 'Confirmação restaurada.',
    'apagada' => 'Confirmação apagada do painel.',
    'revisar' => 'A confirmação não foi alterada. O formulário foi atualizado. Tente novamente.',
];
$noticeCode = $_GET['aviso'] ?? '';
$notice = is_string($noticeCode) ? ($notices[$noticeCode] ?? '') : '';

try {
    $db = openGuestList();
    ensureArchiveSchema($db);
    $key = organizerSigningKey($db);
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $action = $_POST['acao'] ?? '';
        $expires = filter_var($_POST['validade'] ?? null, FILTER_VALIDATE_INT);
        $token = $_POST['token'] ?? null;
        $actions = [
            'arquivar' => ['INSERT OR IGNORE INTO arquivo (confirmacao_id) SELECT id FROM confirmacoes WHERE id = ?', 'arquivada'],
            'restaurar' => ['DELETE FROM arquivo WHERE confirmacao_id = ? AND apagada = 0', 'restaurada'],
            'apagar' => ['INSERT INTO arquivo (confirmacao_id, apagada) SELECT id, 1 FROM confirmacoes WHERE id = ?
                ON CONFLICT (confirmacao_id) DO UPDATE SET apagada = 1 WHERE arquivo.apagada = 0', 'apagada'],
        ];
        if (!$id || !is_string($action) || !isset($actions[$action]) || !$expires || $expires <= time()
            || !is_string($token) || !hash_equals(actionToken($key, $action, $id, $expires), $token)) {
            header('Location: ?lista=' . $list . '&aviso=revisar', true, 303);
            exit;
        }
        [$sql, $success] = $actions[$action];
        $change = $db->prepare($sql);
        $change->execute([$id]);
        $result = $change->rowCount() === 0 ? 'atualizada' : $success;
        header('Location: ?lista=' . $list . '&aviso=' . $result, true, 303);
        exit;
    }

    $db->beginTransaction();
    $visible = ' FROM confirmacoes c LEFT JOIN arquivo a ON c.id = a.confirmacao_id WHERE COALESCE(a.apagada, 0) = 0';
    $counts = $db->query('SELECT COUNT(*) AS total, COUNT(a.confirmacao_id) AS arquivadas' . $visible)->fetch(PDO::FETCH_ASSOC);
    $query = 'SELECT c.*' . $visible . ' AND a.confirmacao_id IS ' . ($archived ? 'NOT NULL' : 'NULL') . ' ORDER BY c.id DESC';
    $guests = $db->query($query)->fetchAll(PDO::FETCH_ASSOC);
    $db->commit();
    $formAction = $archived ? 'restaurar' : 'arquivar';
    $formExpires = time() + 12 * 60 * 60;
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
          <div class="note-actions">
            <?php renderActionForm($formAction, $archived ? 'Desarquivar' : 'Arquivar', $guest, $list, $key, $formExpires); ?>
            <details class="delete-choice">
              <summary>Apagar<span class="sr-only"> confirmação de <?= escaped($guest['nome']) ?></span></summary>
              <p>A confirmação sairá das duas listas e da contagem do painel.</p>
              <?php renderActionForm('apagar', 'Confirmar exclusão', $guest, $list, $key, $formExpires); ?>
            </details>
          </div>
        </footer>
      </article>
    <?php endforeach; ?>
    </div>
  </main>
</body>
</html>
