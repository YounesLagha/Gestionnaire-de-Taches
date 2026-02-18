<?php
// fonctions utilitaires pour verifier l'authentification

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// bloque si pas connecte
function requireAuth() {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode(['error' => 'Non authentifie']);
        exit;
    }
}

// bloque si pas proprietaire ou admin
function requireTaskAccess($taskUserId) {
    $isAdmin = ($_SESSION['role'] ?? 'user') === 'admin';
    if (!$isAdmin && $_SESSION['user_id'] != $taskUserId) {
        http_response_code(403);
        echo json_encode(['error' => 'Acces non autorise']);
        exit;
    }
}
