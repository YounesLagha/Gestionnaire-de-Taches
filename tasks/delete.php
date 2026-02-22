<?php
// delete.php - supprimer une tache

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
$taskId = intval($data['id'] ?? 0);

if (!$taskId) {
    http_response_code(400);
    echo json_encode(['error' => 'ID requis']);
    exit;
}

// vérifier que la tache existe et que l'utilisateur a le droit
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

// supprimer
try {
    $stmt = $pdo->prepare('DELETE FROM tasks WHERE id = ?');
    $stmt->execute([$taskId]);

    echo json_encode(['success' => true]);
    exit;
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur suppression']);
    exit;
}
