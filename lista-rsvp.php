<?php
declare(strict_types=1);

function openGuestList(): PDO
{
    $root = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if (!$root || dirname($root) === $root) {
        throw new RuntimeException('Diretório da hospedagem indisponível.');
    }
    $dir = dirname($root) . '/arthur-rsvp-privado';
    if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) {
        throw new RuntimeException('Diretório privado indisponível.');
    }
    $db = new PDO('sqlite:' . $dir . '/confirmacoes.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_TIMEOUT => 5,
    ]);
    $db->exec('CREATE TABLE IF NOT EXISTS confirmacoes (
        id INTEGER PRIMARY KEY,
        nome TEXT NOT NULL COLLATE NOCASE,
        telefone TEXT NOT NULL,
        mensagem TEXT NOT NULL,
        certeza INTEGER NOT NULL CHECK (certeza = 1),
        confirmado_em TEXT NOT NULL,
        UNIQUE (nome, telefone)
    )');
    return $db;
}
