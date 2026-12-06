<?php
declare(strict_types=1);

const SESSION_LIFETIME = 43200;
const DUMMY_PASSWORD_HASH = '$2y$12$CSotPPIbzJ3XGW8JXT4YVuigBo8.5UcYpkKiM1wMthoHsIMNvOFOW';

function tasteOrigin(): string {
    return rtrim(getenv('TASTE_ORIGIN') ?: 'http://127.0.0.1:8080', '/');
}

function dataDirectory(): string {
    return getenv('TASTE_DATA_DIR') ?: dirname(__DIR__) . '/var';
}

function db(): PDO {
    $db = new PDO('sqlite:' . dataDirectory() . '/taste.sqlite', null, null, [
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_TIMEOUT => 5,
    ]);
    $db->exec('PRAGMA foreign_keys = ON');
    return $db;
}

function startTasteSession(): void {
    if (!session_start([
        'name' => 'taste_session',
        'save_path' => dataDirectory() . '/sessions',
        'use_strict_mode' => 1,
        'use_only_cookies' => 1,
        'cookie_httponly' => 1,
        'cookie_secure' => str_starts_with(tasteOrigin(), 'https://'),
        'cookie_samesite' => 'Lax',
        'gc_maxlifetime' => SESSION_LIFETIME,
    ])) {
        throw new RuntimeException('Session storage is unavailable.');
    }
    if (isset($_SESSION['expires']) && $_SESSION['expires'] <= time()) {
        $_SESSION = [];
    }
}

function validUsername(string $username): bool {
    return preg_match('/\A[a-z0-9][a-z0-9_.-]{2,63}\z/', $username) === 1;
}
