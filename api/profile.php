<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = get_pdo();

if ($method === 'GET') {
    $stmt = $pdo->query('SELECT id, name, address, phone, maps_url, licences_json, pharmacists_json, last_updated FROM pharmacy_profile WHERE id = 1 LIMIT 1');
    $profile = $stmt->fetch();

    if (!$profile) {
        json_response(['error' => 'Pharmacy profile not found.'], 404);
    }

    $profile['licences'] = json_decode((string) $profile['licences_json'], true) ?: [];
    $profile['pharmacists'] = json_decode((string) $profile['pharmacists_json'], true) ?: [];
    unset($profile['licences_json'], $profile['pharmacists_json']);

    json_response(['profile' => $profile]);
}

if ($method === 'POST' || $method === 'PUT') {
    $user = require_auth();
    $input = get_json_input();

    $name = trim((string) ($input['name'] ?? ''));
    $address = trim((string) ($input['address'] ?? ''));
    $phone = trim((string) ($input['phone'] ?? ''));
    $mapsUrl = trim((string) ($input['maps_url'] ?? ''));
    $licences = is_array($input['licences'] ?? null) ? $input['licences'] : [];
    $pharmacists = is_array($input['pharmacists'] ?? null) ? $input['pharmacists'] : [];

    if ($name === '' || $address === '' || $phone === '') {
        json_response(['error' => 'Pharmacy name, address, and phone are required.'], 400);
    }

    $stmt = $pdo->prepare(
        'UPDATE pharmacy_profile
         SET name = :name, address = :address, phone = :phone, maps_url = :maps_url,
             licences_json = :licences_json, pharmacists_json = :pharmacists_json, last_updated = NOW()
         WHERE id = 1'
    );
    $stmt->execute([
        ':name'             => $name,
        ':address'          => $address,
        ':phone'            => $phone,
        ':maps_url'         => $mapsUrl,
        ':licences_json'    => json_encode($licences, JSON_UNESCAPED_UNICODE),
        ':pharmacists_json' => json_encode($pharmacists, JSON_UNESCAPED_UNICODE),
    ]);

    log_audit($pdo, $user['username'], 'PROFILE_UPDATE', "Updated pharmacy profile: {$name}");
    json_response(['message' => 'Pharmacy profile updated successfully.']);
}

json_response(['error' => 'Method not allowed.'], 405);
