<?php
declare(strict_types=1);

require dirname(__DIR__) . '/src/bootstrap.php';

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($path !== '/' && $path !== '/index.php') {
    http_response_code(404);
    exit('Page not found.');
}

header('Cache-Control: private, no-store');
header('Content-Security-Policy: default-src \'none\'; script-src \'self\'; style-src \'self\'; img-src \'self\' https://www.themealdb.com; connect-src \'self\' https://www.themealdb.com; form-action \'self\'; frame-ancestors \'none\'; base-uri \'none\'');
header('Referrer-Policy: same-origin');
header('X-Content-Type-Options: nosniff');

startTasteSession();
$csrf = $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$error = '';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== tasteOrigin()
        || !is_string($_POST['csrf'] ?? null)
        || !hash_equals($csrf, $_POST['csrf'])) {
        http_response_code(403);
        exit('Reload the page and try again.');
    }
    $action = $_POST['action'] ?? '';
    if ($action === 'sign-out') {
        $_SESSION = [];
        $cookie = session_get_cookie_params();
        unset($cookie['lifetime']);
        setcookie(session_name(), '', [...$cookie, 'expires' => 1]);
        session_destroy();
        header('Location: /', true, 303);
        exit;
    }
    if ($action !== 'sign-in') {
        http_response_code(400);
        exit('Unknown action.');
    }

    $username = is_string($_POST['username'] ?? null) ? strtolower(trim($_POST['username'])) : '';
    $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
    if (validUsername($username) && strlen($password) > 0 && strlen($password) <= 72
        && !str_contains($password, "\0")) {
        $db = db();
        $now = time();
        $db->prepare('DELETE FROM login_limits WHERE expires <= ?')->execute([$now]);
        $limit = $db->prepare(
            'INSERT INTO login_limits (address, attempts, expires) VALUES (?, 1, ?)
             ON CONFLICT (address) DO UPDATE SET attempts = MIN(attempts + 1, 11)
             RETURNING attempts'
        );
        $limit->execute([$_SERVER['REMOTE_ADDR'], $now + 600]);
        $attempts = (int) $limit->fetchColumn();
        $limit->closeCursor();

        if ($attempts > 10) {
            http_response_code(429);
            $error = 'Too many sign-in attempts. Try again in a few minutes.';
        } else {
            $lookup = $db->prepare('SELECT account_id, password_hash FROM users WHERE username = ?');
            $lookup->execute([$username]);
            $user = $lookup->fetch();
            // This public dummy hash keeps the same work factor for unknown usernames.
            $hash = $user['password_hash'] ?? DUMMY_PASSWORD_HASH;
            if (password_verify($password, $hash) && $user !== false) {
                if (!session_regenerate_id(true)) {
                    throw new RuntimeException('Could not establish a session.');
                }
                $_SESSION = [
                    'account' => $user['account_id'],
                    'expires' => $now + SESSION_LIFETIME,
                ];
                header('Location: /', true, 303);
                exit;
            }
        }
    }

    if ($error === '') {
        http_response_code(401);
        $error = 'Username or password is incorrect.';
    }
} elseif ($method !== 'GET' && $method !== 'HEAD') {
    header('Allow: GET, HEAD, POST');
    http_response_code(405);
    exit;
}

$signedIn = isset($_SESSION['account']);
session_write_close();
require dirname(__DIR__) . ($signedIn ? '/src/app.php' : '/src/sign-in.php');
