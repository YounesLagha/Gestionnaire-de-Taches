<?php
// create.php - ajouter une nouvelle tache

header('Content-Type: application/json');

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../auth/auth_check.php';
requireAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Methode non autorisee']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

$title = trim($data['title'] ?? '');
$description = trim($data['description'] ?? '');
$due_date = trim($data['due_date'] ?? '');
$priority = trim($data['priority'] ?? 'moyenne');
$category_id = $data['category_id'] ?? null;
$user_id = $_SESSION['user_id'];

// validations
$errors = [];

if (empty($title)) $errors[] = 'Titre requis';
elseif (strlen($title) > 255) $errors[] = 'Titre trop long (max 255)';

if (empty($description)) $errors[] = 'Description requise';

if (empty($due_date)) $errors[] = 'Date requise';
elseif (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $due_date)) $errors[] = 'Format de date invalide';

if (!in_array($priority, ['faible', 'moyenne', 'haute'])) $errors[] = 'Priorite invalide';

if (!empty($errors)) {
    http_response_code(400);
    echo json_encode(['errors' => $errors]);
    exit;
}

// vérifier que la catégorie existe si elle est fournie
if (!empty($category_id)) {
    $stmt = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
    $stmt->execute([intval($category_id)]);
    if (!$stmt->fetch()) {
        http_response_code(400);
        echo json_encode(['error' => 'Categorie invalide']);
        exit;
    }
}

try {
    $stmt = $pdo->prepare(
        'INSERT INTO tasks (title, description, due_date, priority, status, category_id, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );

    $stmt->execute([$title, $description, $due_date, $priority, 'à faire', $category_id ?: null, $user_id]);

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'taskId' => $pdo->lastInsertId()
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur lors de la creation']);
    exit;
    }
