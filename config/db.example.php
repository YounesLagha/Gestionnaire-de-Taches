<?php
// copier ce fichier en db.php et remplir les valeurs
$host = 'localhost';
$db   = 'projet1_ift';
$user = 'VOTRE_USER';
$pass = 'VOTRE_MOT_DE_PASSE';
$port = '3306';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;port=$port;dbname=$db;charset=$charset";

$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
];

$pdo = new PDO($dsn, $user, $pass, $options);
