<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    if (!empty($_SESSION['user_id']) && !empty($_SESSION['username'])) {
        json_response([
            'authenticated' => true,
            'user' => [
                'username' => $_SESSION['username'],
                'role'     => $_SESSION['role'] ?? 'admin',
            ],
        ]);
    }
    json_response(['authenticated' => false]);
}

if ($method === 'POST') {
    $action = $_GET['action'] ?? 'login';
    if ($action === 'logout') {
        $_SESSION = [];
        session_destroy();
        json_response(['authenticated' => false, 'message' => 'Logged out successfully.']);
    }

    $input = get_json_input();
    $username = trim((string) ($input['username'] ?? ''));
    $password = (string) ($input['password'] ?? '');

    if ($username === '' || $password === '') {
        json_response(['error' => 'Username and password are required.'], 400);
    }

    $pdo = get_pdo();
    $stmt = $pdo->prepare('SELECT id, username, password_hash, role FROM users WHERE username = :username LIMIT 1');
    $stmt->execute([':username' => $username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_response(['error' => 'Invalid username or password.'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['username'] = $user['username'];
    $_SESSION['role'] = $user['role'];

    log_audit($pdo, $user['username'], 'LOGIN', 'Admin user logged in.');

    json_response([
        'authenticated' => true,
        'user' => [
            'username' => $user['username'],
            'role'     => $user['role'],
        ],
    ]);
}

if ($method === 'DELETE') {
    $_SESSION = [];
    session_destroy();
    json_response(['authenticated' => false, 'message' => 'Logged out successfully.']);
}

json_response(['error' => 'Method not allowed.'], 405);
