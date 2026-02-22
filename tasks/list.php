<?php
// list.php - récuperer les taches avec filtres et pagination

header('Content-Type: application/json');

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../auth/auth_check.php';
requireAuth();

$page = max(1, intval($_GET['page'] ?? 1));
$status = $_GET['status'] ?? null;
$category_id = $_GET['category_id'] ?? null;
$priority = $_GET['priority'] ?? null;
$search = $_GET['search'] ?? '';

$perPage = 15;
$offset = ($page - 1) * $perPage;

// construction de la requete avec les filtres
$query = 'SELECT t.*, c.name AS category_name, c.color, u.email AS user_email
          FROM tasks t
          LEFT JOIN categories c ON t.category_id = c.id
          LEFT JOIN users u ON t.user_id = u.id
          WHERE 1=1';

$params = [];
$isAdmin = ($_SESSION['role'] ?? 'user') === 'admin';

// un utilisateur normal voit seulement ses taches
if (!$isAdmin) {
    $query .= ' AND t.user_id = ?';
    $params[] = $_SESSION['user_id'];
}

if (!empty($status) && in_array($status, ['à faire', 'en cours', 'terminé'])) {
    $query .= ' AND t.status = ?';
    $params[] = $status;
}

if (!empty($category_id)) {
    $query .= ' AND t.category_id = ?';
    $params[] = intval($category_id);
}

if (!empty($priority) && in_array($priority, ['faible', 'moyenne', 'haute'])) {
    $query .= ' AND t.priority = ?';
    $params[] = $priority;
}

if (!empty($search)) {
    $query .= ' AND (t.title LIKE ? OR t.description LIKE ?)';
    $term = '%' . $search . '%';
    $params[] = $term;
    $params[] = $term;
}

$query .= ' ORDER BY t.due_date ASC';

// compter le total
try {
    $countQuery = preg_replace('/SELECT .*? FROM/s', 'SELECT COUNT(*) AS total FROM', $query);
    $stmtCount = $pdo->prepare($countQuery);
    $stmtCount->execute($params);
    $totalTasks = $stmtCount->fetch()['total'] ?? 0;
    $totalPages = max(1, ceil($totalTasks / $perPage));
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur comptage']);
    exit;
}

// récuperer la page
try {
    $query .= ' LIMIT ' . intval($perPage) . ' OFFSET ' . intval($offset);
    $stmt = $pdo->prepare($query);
    $stmt->execute($params);
    $tasks = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'data' => $tasks,
        'pagination' => [
            'page' => $page,
            'perPage' => $perPage,
            'total' => intval($totalTasks),
            'totalPages' => $totalPages,
            'hasNextPage' => $page < $totalPages,
            'hasPrevPage' => $page > 1
        ]
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur chargement taches']);
    exit;
}
