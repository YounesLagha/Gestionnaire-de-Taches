<?php
// update.php - modifier une tache existante

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Methode non autorisee']);
    exit;
}

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../auth/auth_check.php';
requireAuth();

$data = json_decode(file_get_contents('php://input'), true);
$taskId = intval($data['id'] ?? 0);

if (!$taskId) {
    http_response_code(400);
    echo json_encode(['error' => 'ID requis']);
    exit;
}

// vérifier que la tache existe
try {
    $stmt = $pdo->prepare('SELECT id, user_id FROM tasks WHERE id = ?');
    $stmt->execute([$taskId]);
    $task = $stmt->fetch();

    if (!$task) {
        http_response_code(404);
        echo json_encode(['error' => 'Tache non trouvee']);
        exit;
    }

    requireTaskAccess($task['user_id']);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur serveur']);
    exit;
}

// construire la requete de mise a jour dynamiquement
$updates = [];
$values = [];

if (isset($data['title'])) {
    $title = trim($data['title']);
    if (empty($title)) { http_response_code(400); echo json_encode(['error' => 'Titre vide']); exit; }
    if (strlen($title) > 255) { http_response_code(400); echo json_encode(['error' => 'Titre trop long']); exit; }
    $updates[] = 'title = ?';
    $values[] = $title;
}

if (isset($data['description'])) {
    $desc = trim($data['description']);
    if (empty($desc)) { http_response_code(400); echo json_encode(['error' => 'Description vide']); exit; }
    $updates[] = 'description = ?';
    $values[] = $desc;
}

if (isset($data['due_date'])) {
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $data['due_date'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Format date invalide']);
        exit;
    }
    $updates[] = 'due_date = ?';
    $values[] = $data['due_date'];
}

if (isset($data['priority'])) {
    if (!in_array($data['priority'], ['faible', 'moyenne', 'haute'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Priorite invalide']);
        exit;
    }
    $updates[] = 'priority = ?';
    $values[] = $data['priority'];
}

if (isset($data['status'])) {
    if (!in_array($data['status'], ['à faire', 'en cours', 'terminé'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Statut invalide']);
        exit;
    }
    $updates[] = 'status = ?';
    $values[] = $data['status'];
}

if (isset($data['category_id'])) {
    if ($data['category_id'] !== null && $data['category_id'] !== '') {
        $catId = intval($data['category_id']);
        $stmt = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
        $stmt->execute([$catId]);
        if (!$stmt->fetch()) {
            http_response_code(400);
            echo json_encode(['error' => 'Categorie invalide']);
            exit;
        }
        $updates[] = 'category_id = ?';
        $values[] = $catId;
    } else {
        $updates[] = 'category_id = NULL';
    }
}

if (empty($updates)) {
    http_response_code(400);
    echo json_encode(['error' => 'Rien a modifier']);
    exit;
}

// exécuter l'update
try {
    $values[] = $taskId;
    $sql = 'UPDATE tasks SET ' . implode(', ', $updates) . ' WHERE id = ?';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($values);

    echo json_encode(['success' => true, 'taskId' => $taskId]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur mise a jour']);
    exit;
}
