<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_response(['error' => 'Method not allowed.'], 405);
}

$pdo = get_pdo();
$stmt = $pdo->query('SELECT id, name, address, phone, maps_url, licences_json, pharmacists_json, last_updated FROM pharmacy_profile WHERE id = 1 LIMIT 1');
$profile = $stmt->fetch();

if (!$profile) {
    json_response(['error' => 'Pharmacy profile not found.'], 404);
}

$profile['licences'] = json_decode((string) $profile['licences_json'], true) ?: [];
$profile['pharmacists'] = json_decode((string) $profile['pharmacists_json'], true) ?: [];
unset($profile['licences_json'], $profile['pharmacists_json']);

json_response(['profile' => $profile]);
