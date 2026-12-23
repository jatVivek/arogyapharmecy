<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = get_pdo();

if ($method === 'GET') {
    $q = trim((string) ($_GET['q'] ?? ''));
    $category = trim((string) ($_GET['category'] ?? ''));
    $inStockOnly = ($_GET['in_stock'] ?? '') === '1';

    $sql = 'SELECT id, brand_name, generic_name, manufacturer, category, ptr, ptc, mrp, stock_status, updated_at FROM medicines WHERE 1=1';
    $params = [];

    if ($q !== '') {
        $sql .= ' AND (brand_name LIKE :q1 OR generic_name LIKE :q2 OR manufacturer LIKE :q3)';
        $like = '%' . $q . '%';
        $params[':q1'] = $like;
        $params[':q2'] = $like;
        $params[':q3'] = $like;
    }

    if ($category !== '' && $category !== 'All') {
        $sql .= ' AND category = :category';
        $params[':category'] = $category;
    }

    if ($inStockOnly) {
        $sql .= " AND stock_status = 'In Stock'";
    }

    $sql .= ' ORDER BY brand_name ASC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $medicines = $stmt->fetchAll();

    $catStmt = $pdo->query('SELECT DISTINCT category FROM medicines ORDER BY category ASC');
    $categories = $catStmt->fetchAll(PDO::FETCH_COLUMN);

    json_response([
        'medicines'  => $medicines,
        'categories' => $categories,
        'count'      => count($medicines),
    ]);
}

// All write operations require admin session
$user = require_auth();

if ($method === 'POST') {
    $input = get_json_input();
    $data = validate_medicine_input($input);

    $stmt = $pdo->prepare(
        'INSERT INTO medicines (brand_name, generic_name, manufacturer, category, ptr, ptc, mrp, stock_status)
         VALUES (:brand_name, :generic_name, :manufacturer, :category, :ptr, :ptc, :mrp, :stock_status)'
    );
    $stmt->execute($data);
    $id = (int) $pdo->lastInsertId();

    touch_last_updated($pdo);
    log_audit($pdo, $user['username'], 'CREATE', "Added medicine: {$data[':brand_name']} (ID #{$id})");

    json_response(['message' => 'Medicine added successfully.', 'id' => $id], 201);
}

if ($method === 'PUT') {
    $input = get_json_input();
    $id = (int) ($input['id'] ?? $_GET['id'] ?? 0);
    if ($id <= 0) {
        json_response(['error' => 'Valid medicine ID is required.'], 400);
    }

    $data = validate_medicine_input($input);
    $data[':id'] = $id;

    $stmt = $pdo->prepare(
        'UPDATE medicines
         SET brand_name = :brand_name, generic_name = :generic_name, manufacturer = :manufacturer,
             category = :category, ptr = :ptr, ptc = :ptc, mrp = :mrp, stock_status = :stock_status
         WHERE id = :id'
    );
    $stmt->execute($data);

    touch_last_updated($pdo);
    log_audit($pdo, $user['username'], 'UPDATE', "Updated medicine: {$data[':brand_name']} (ID #{$id})");

    json_response(['message' => 'Medicine updated successfully.']);
}

if ($method === 'DELETE') {
    $input = get_json_input();
    $id = (int) ($input['id'] ?? $_GET['id'] ?? 0);
    if ($id <= 0) {
        json_response(['error' => 'Valid medicine ID is required.'], 400);
    }

    $find = $pdo->prepare('SELECT brand_name FROM medicines WHERE id = :id LIMIT 1');
    $find->execute([':id' => $id]);
    $row = $find->fetch();

    if (!$row) {
        json_response(['error' => 'Medicine not found.'], 404);
    }

    $del = $pdo->prepare('DELETE FROM medicines WHERE id = :id');
    $del->execute([':id' => $id]);

    touch_last_updated($pdo);
    log_audit($pdo, $user['username'], 'DELETE', "Deleted medicine: {$row['brand_name']} (ID #{$id})");

    json_response(['message' => 'Medicine deleted successfully.']);
}

json_response(['error' => 'Method not allowed.'], 405);

function validate_medicine_input(array $input): array
{
    $brand = trim((string) ($input['brand_name'] ?? ''));
    $generic = trim((string) ($input['generic_name'] ?? ''));
    $manufacturer = trim((string) ($input['manufacturer'] ?? ''));
    $category = trim((string) ($input['category'] ?? ''));
    $stockStatus = trim((string) ($input['stock_status'] ?? 'In Stock'));

    if ($brand === '' || $generic === '' || $manufacturer === '' || $category === '') {
        json_response(['error' => 'Brand name, generic/salt, manufacturer, and category are required.'], 400);
    }

    $ptr = $input['ptr'] ?? null;
    $ptc = $input['ptc'] ?? null;
    $mrp = $input['mrp'] ?? null;

    if (!is_numeric($ptr) || !is_numeric($ptc) || !is_numeric($mrp)) {
        json_response(['error' => 'PTR, PTC, and MRP must be valid numeric values.'], 400);
    }

    $ptrVal = round((float) $ptr, 2);
    $ptcVal = round((float) $ptc, 2);
    $mrpVal = round((float) $mrp, 2);

    if ($ptrVal < 0 || $ptcVal < 0 || $mrpVal < 0) {
        json_response(['error' => 'Prices cannot be negative.'], 400);
    }

    $allowedStatuses = ['In Stock', 'Low Stock', 'Out of Stock'];
    if (!in_array($stockStatus, $allowedStatuses, true)) {
        $stockStatus = 'In Stock';
    }

    return [
        ':brand_name'   => $brand,
        ':generic_name' => $generic,
        ':manufacturer' => $manufacturer,
        ':category'     => $category,
        ':ptr'          => $ptrVal,
        ':ptc'          => $ptcVal,
        ':mrp'          => $mrpVal,
        ':stock_status' => $stockStatus,
    ];
}
