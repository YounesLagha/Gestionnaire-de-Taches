<?php
// categories.php - renvoie la liste des categories

header('Content-Type: application/json');

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../auth/auth_check.php';
requireAuth();

try {
    $stmt = $pdo->query('SELECT id, name, color FROM categories ORDER BY name ASC');
    echo json_encode([
        'success' => true,
        'data' => $stmt->fetchAll()
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur chargement categories']);
}
