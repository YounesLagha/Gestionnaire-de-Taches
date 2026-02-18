-- schema.sql - Base de données du gestionnaire de tâches académiques
-- Exécuter ce script dans phpMyAdmin ou en ligne de commande MySQL

CREATE DATABASE IF NOT EXISTS projet1_ift CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE projet1_ift;

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Table des catégories
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(7) DEFAULT '#3498db'
) ENGINE=InnoDB;

-- Table des tâches
CREATE TABLE IF NOT EXISTS tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    due_date DATE NOT NULL,
    priority ENUM('faible', 'moyenne', 'haute') DEFAULT 'moyenne',
    status ENUM('à faire', 'en cours', 'terminé') DEFAULT 'à faire',
    category_id INT DEFAULT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Catégories par défaut
INSERT INTO categories (name, color) VALUES
('Cours', '#3498db'),
('Devoir', '#e74c3c'),
('Examen', '#f39c12'),
('Projet', '#9b59b6'),
('Stage', '#2ecc71'),
('Recherche', '#1abc9c');

-- Compte administrateur (mot de passe : ift3225)
INSERT INTO users (email, password, role) VALUES
('admin@ift3225.ca', '$2y$10$bFWazh/DQjMsyk5Hwu0D4.U0jnk2kdXXB8cIBKirOn3uMW.cEfG6C', 'admin');
