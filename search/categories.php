<?php
// categories.php - renvoie la liste des catégories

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
    exit;
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur chargement categories']);
    exit;
}