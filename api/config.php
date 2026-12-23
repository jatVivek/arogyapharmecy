<?php
declare(strict_types=1);

/**
 * Hostinger MySQL Database Configuration
 * Update these 4 constants with your Hostinger hPanel > Databases > Management credentials.
 */
define('DB_HOST', 'localhost');          // Usually 'localhost' on Hostinger
define('DB_NAME', 'u123456789_pharmacy'); // Your Hostinger MySQL Database Name
define('DB_USER', 'u123456789_admin');    // Your Hostinger MySQL Username
define('DB_PASS', 'YourStrongPassword!'); // Your Hostinger MySQL Password

// Security & JSON Headers
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
    ]);
    session_start();
}

function get_pdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', DB_HOST, DB_NAME);
    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
    } catch (PDOException $e) {
        json_response(['error' => 'Database connection failed. Check api/config.php credentials.'], 500);
    }

    return $pdo;
}

function json_response(array $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function get_json_input(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function require_auth(): array
{
    if (empty($_SESSION['user_id']) || empty($_SESSION['username'])) {
        json_response(['error' => 'Unauthorized. Please log in.'], 401);
    }
    return [
        'id'       => (int) $_SESSION['user_id'],
        'username' => (string) $_SESSION['username'],
        'role'     => (string) ($_SESSION['role'] ?? 'admin'),
    ];
}

function touch_last_updated(PDO $pdo): void
{
    $stmt = $pdo->prepare('UPDATE pharmacy_profile SET last_updated = NOW() WHERE id = 1');
    $stmt->execute();
}

function log_audit(PDO $pdo, string $username, string $actionType, string $description): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO audit_logs (username, action_type, description) VALUES (:username, :action_type, :description)'
    );
    $stmt->execute([
        ':username'    => $username,
        ':action_type' => $actionType,
        ':description' => $description,
    ]);
}
