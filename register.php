<?php
// register.php - inscription utilisateur

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Methode non autorisee']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';
$confirmPassword = $data['confirmPassword'] ?? '';

// validations
$errors = [];

if (empty($email)) {
    $errors[] = 'Email requis';
} elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors[] = 'Format email invalide';
}

if (empty($password)) {
    $errors[] = 'Mot de passe requis';
} elseif (strlen($password) < 6) {
    $errors[] = 'Le mot de passe doit faire au moins 6 caracteres';
}

if ($password !== $confirmPassword) {
    $errors[] = 'Les mots de passe ne correspondent pas';
}

if (!empty($errors)) {
    http_response_code(400);
    echo json_encode(['errors' => $errors]);
    exit;
}

require_once __DIR__ . '/config/db.php';

// verifier si le email existe deja
try {
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([$email]);

    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode(['error' => 'Cet email est deja utilise']);
        exit;
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur serveur']);
    exit;
}

// creer le compte
try {
    $hash = password_hash($password, PASSWORD_BCRYPT);

    $stmt = $pdo->prepare('INSERT INTO users (email, password, role) VALUES (?, ?, ?)');
    $stmt->execute([$email, $hash, 'user']);

    $userId = $pdo->lastInsertId();

    $_SESSION['user_id'] = $userId;
    $_SESSION['email'] = $email;
    $_SESSION['role'] = 'user';

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'userId' => $userId,
        'email' => $email,
        'role' => 'user'
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur lors de l\'inscription']);
}
