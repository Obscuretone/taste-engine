<?php
declare(strict_types=1);

require dirname(__DIR__) . '/src/bootstrap.php';

$username = strtolower($argv[1] ?? '');
if ($argc !== 2 || !validUsername($username)) {
    fwrite(STDERR, "Usage: php bin/create-user.php username\nUse 3–64 letters, digits, dots, underscores, or hyphens. Start with a letter or digit.\n");
    exit(1);
}

umask(0077);
$sessions = dataDirectory() . '/sessions';
if (!is_dir($sessions) && !mkdir($sessions, 0700, true) && !is_dir($sessions)) {
    throw new RuntimeException('Could not initialize private storage.');
}

$password = bin2hex(random_bytes(18));
$db = db();
$db->exec((string) file_get_contents(dirname(__DIR__) . '/src/schema.sql'));
$insert = $db->prepare(
    'INSERT INTO users (account_id, username, password_hash) VALUES (?, ?, ?)
     ON CONFLICT (username) DO NOTHING'
);
$insert->execute([bin2hex(random_bytes(32)), $username, password_hash($password, PASSWORD_DEFAULT)]);
if ($insert->rowCount() === 0) {
    fwrite(STDERR, "That username already exists.\n");
    exit(1);
}
echo "Username: $username\nPassword: $password\n";
