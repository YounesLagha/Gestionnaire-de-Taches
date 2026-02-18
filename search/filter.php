<?php
// filter.php - filtrage avance des taches (recherche, dates, etc.)

header('Content-Type: application/json');

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../auth/auth_check.php';
requireAuth();

$search = $_GET['search'] ?? '';
$category_id = $_GET['category_id'] ?? null;
$status = $_GET['status'] ?? null;
$priority = $_GET['priority'] ?? null;
$date_from = $_GET['date_from'] ?? null;
$date_to = $_GET['date_to'] ?? null;

$isAdmin = ($_SESSION['role'] ?? 'user') === 'admin';

$query = 'SELECT t.*, c.name AS category_name, c.color, u.email AS user_email
          FROM tasks t
          LEFT JOIN categories c ON t.category_id = c.id
          LEFT JOIN users u ON t.user_id = u.id
          WHERE 1=1';

$params = [];

if (!$isAdmin) {
    $query .= ' AND t.user_id = ?';
    $params[] = $_SESSION['user_id'];
}

if (!empty($search)) {
    $query .= ' AND (t.title LIKE ? OR t.description LIKE ?)';
    $term = '%' . $search . '%';
    $params[] = $term;
    $params[] = $term;
}

if (!empty($category_id)) {
    $query .= ' AND t.category_id = ?';
    $params[] = intval($category_id);
}

if (!empty($status) && in_array($status, ['à faire', 'en cours', 'terminé'])) {
    $query .= ' AND t.status = ?';
    $params[] = $status;
}

if (!empty($priority) && in_array($priority, ['faible', 'moyenne', 'haute'])) {
    $query .= ' AND t.priority = ?';
    $params[] = $priority;
}

if (!empty($date_from) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date_from)) {
    $query .= ' AND t.due_date >= ?';
    $params[] = $date_from;
}

if (!empty($date_to) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date_to)) {
    $query .= ' AND t.due_date <= ?';
    $params[] = $date_to;
}

$query .= ' ORDER BY t.due_date ASC LIMIT 50';

try {
    $stmt = $pdo->prepare($query);
    $stmt->execute($params);
    $tasks = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'data' => $tasks,
        'count' => count($tasks)
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur recherche']);
}
