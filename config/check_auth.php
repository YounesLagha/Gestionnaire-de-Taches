<?php
// vérifie si l'utilisateur est connecté et renvoie son info
header('Content-Type: application/json');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (isset($_SESSION['user_id']) && isset($_SESSION['email'])) {
    echo json_encode([
        'authenticated' => true,
        'user' => [
            'userId' => $_SESSION['user_id'],
            'email' => $_SESSION['email'],
            'role' => $_SESSION['role'] ?? 'user'
        ]
    ]);
} else {
    echo json_encode(['authenticated' => false]);
    exit;
}
