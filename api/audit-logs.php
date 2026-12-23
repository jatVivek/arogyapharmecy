<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_response(['error' => 'Method not allowed.'], 405);
}

require_auth();

$pdo = get_pdo();
$limit = min(100, max(10, (int) ($_GET['limit'] ?? 50)));

$stmt = $pdo->prepare('SELECT id, username, action_type, description, created_at FROM audit_logs ORDER BY id DESC LIMIT :lim');
$stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
$stmt->execute();

json_response(['logs' => $stmt->fetchAll()]);
