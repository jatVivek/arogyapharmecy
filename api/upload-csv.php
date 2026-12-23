<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    json_response(['error' => 'Method not allowed.'], 405);
}

$user = require_auth();

if (empty($_FILES['csv_file']) || $_FILES['csv_file']['error'] !== UPLOAD_ERR_OK) {
    json_response(['error' => 'Please upload a valid CSV file.'], 400);
}

$tmpPath = $_FILES['csv_file']['tmp_name'];
$handle = fopen($tmpPath, 'r');
if ($handle === false) {
    json_response(['error' => 'Unable to read uploaded CSV file.'], 400);
}

$pdo = get_pdo();
$allowedStatuses = ['In Stock', 'Low Stock', 'Out of Stock'];
$inserted = 0;
$skipped = 0;
$rowNum = 0;

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'INSERT INTO medicines (brand_name, generic_name, manufacturer, category, ptr, ptc, mrp, stock_status)
         VALUES (:brand_name, :generic_name, :manufacturer, :category, :ptr, :ptc, :mrp, :stock_status)'
    );

    while (($row = fgetcsv($handle, 4096, ',')) !== false) {
        $rowNum++;
        // Skip header row
        if ($rowNum === 1 && isset($row[0]) && stripos(trim($row[0]), 'brand') !== false) {
            continue;
        }

        if (count($row) < 8) {
            $skipped++;
            continue;
        }

        $brand = trim((string) $row[0]);
        $generic = trim((string) $row[1]);
        $manufacturer = trim((string) $row[2]);
        $category = trim((string) $row[3]);
        $ptr = trim((string) $row[4]);
        $ptc = trim((string) $row[5]);
        $mrp = trim((string) $row[6]);
        $status = trim((string) $row[7]);

        if ($brand === '' || $generic === '' || !is_numeric($ptr) || !is_numeric($ptc) || !is_numeric($mrp)) {
            $skipped++;
            continue;
        }

        if (!in_array($status, $allowedStatuses, true)) {
            $status = 'In Stock';
        }

        $stmt->execute([
            ':brand_name'   => $brand,
            ':generic_name' => $generic,
            ':manufacturer' => $manufacturer !== '' ? $manufacturer : 'N/A',
            ':category'     => $category !== '' ? $category : 'General',
            ':ptr'          => round((float) $ptr, 2),
            ':ptc'          => round((float) $ptc, 2),
            ':mrp'          => round((float) $mrp, 2),
            ':stock_status' => $status,
        ]);
        $inserted++;
    }

    fclose($handle);

    touch_last_updated($pdo);
    log_audit($pdo, $user['username'], 'CSV_UPLOAD', "Bulk CSV import: {$inserted} inserted, {$skipped} skipped.");

    $pdo->commit();

    json_response([
        'message'  => "CSV import complete: {$inserted} medicines added ({$skipped} skipped).",
        'inserted' => $inserted,
        'skipped'  => $skipped,
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if (is_resource($handle)) {
        fclose($handle);
    }
    json_response(['error' => 'CSV import failed: ' . $e->getMessage()], 500);
}
