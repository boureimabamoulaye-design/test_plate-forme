-- ========================================================
-- BASE DE DONNÉES MYSQL POUR WAMP SERVER / PHPMYADMIN
-- Nom de la base : test_univ
-- ========================================================

CREATE DATABASE IF NOT EXISTS `test_univ` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `test_univ`;

SET FOREIGN_KEY_CHECKS=0;

-- 1. Table Administrateurs
CREATE TABLE IF NOT EXISTS `administrateurs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(100) NOT NULL,
  `prenom` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `mot_de_passe` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) DEFAULT 'admin',
  `date_creation` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Table Années Académiques
CREATE TABLE IF NOT EXISTS `annees_academiques` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `libelle` VARCHAR(50) NOT NULL UNIQUE,
  `est_active` TINYINT(1) DEFAULT 0,
  `deleted_at` DATETIME DEFAULT NULL,
  `date_creation` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Table Filières
CREATE TABLE IF NOT EXISTS `filieres` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(20) NOT NULL UNIQUE,
  `nom` VARCHAR(150) NOT NULL,
  `prix` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `deleted_at` DATETIME DEFAULT NULL,
  `date_creation` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Table Semestres
CREATE TABLE IF NOT EXISTS `semestres` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(20) NOT NULL UNIQUE,
  `nom` VARCHAR(50) NOT NULL,
  `deleted_at` DATETIME DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Table Matières
CREATE TABLE IF NOT EXISTS `matieres` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(20) NOT NULL,
  `nom` VARCHAR(150) NOT NULL,
  `filiere_id` INT NOT NULL,
  `semestre_id` INT NOT NULL,
  `professeur` VARCHAR(150) DEFAULT NULL,
  `type_ue` VARCHAR(50) DEFAULT 'Majeure',
  `credit` INT DEFAULT 6,
  `support_cours` VARCHAR(255) DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  `date_creation` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`filiere_id`) REFERENCES `filieres`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`semestre_id`) REFERENCES `semestres`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Table Étudiants
CREATE TABLE IF NOT EXISTS `etudiants` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `matricule` VARCHAR(50) NOT NULL UNIQUE,
  `nom` VARCHAR(100) NOT NULL,
  `prenom` VARCHAR(100) NOT NULL,
  `annee_academique_id` INT NOT NULL,
  `date_naissance` DATE DEFAULT NULL,
  `lieu_naissance` VARCHAR(100) DEFAULT NULL,
  `sexe` ENUM('M', 'F') NOT NULL DEFAULT 'M',
  `telephone` VARCHAR(30) DEFAULT NULL,
  `email` VARCHAR(150) DEFAULT NULL,
  `tuteur` VARCHAR(150) DEFAULT NULL,
  `mot_de_passe` VARCHAR(255) NOT NULL,
  `statut` VARCHAR(20) DEFAULT 'actif',
  `est_bloque` TINYINT(1) DEFAULT 0,
  `deleted_at` DATETIME DEFAULT NULL,
  `date_creation` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`annee_academique_id`) REFERENCES `annees_academiques`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Table Inscriptions (Relation centrale : Étudiant + Filière + Année)
CREATE TABLE IF NOT EXISTS `inscriptions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `etudiant_id` INT NOT NULL,
  `filiere_id` INT NOT NULL,
  `annee_academique_id` INT NOT NULL,
  `date_inscription` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `statut` VARCHAR(50) DEFAULT 'valide',
  `deleted_at` DATETIME DEFAULT NULL,
  UNIQUE KEY `uk_etudiant_filiere_annee` (`etudiant_id`, `filiere_id`, `annee_academique_id`),
  FOREIGN KEY (`etudiant_id`) REFERENCES `etudiants`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`filiere_id`) REFERENCES `filieres`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`annee_academique_id`) REFERENCES `annees_academiques`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Table Réinscriptions
CREATE TABLE IF NOT EXISTS `reinscriptions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `inscription_precedente_id` INT NOT NULL,
  `nouvelle_inscription_id` INT NOT NULL,
  `date_reinscription` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `motif` VARCHAR(255) DEFAULT 'Passage en année supérieure',
  FOREIGN KEY (`inscription_precedente_id`) REFERENCES `inscriptions`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`nouvelle_inscription_id`) REFERENCES `inscriptions`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Table Paiements
CREATE TABLE IF NOT EXISTS `paiements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `inscription_id` INT NOT NULL,
  `etudiant_id` INT NOT NULL,
  `montant` DECIMAL(12,2) NOT NULL,
  `date_paiement` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `recu_num` VARCHAR(50) DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  FOREIGN KEY (`inscription_id`) REFERENCES `inscriptions`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`etudiant_id`) REFERENCES `etudiants`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. Table Notes
CREATE TABLE IF NOT EXISTS `notes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `etudiant_id` INT NOT NULL,
  `matiere_id` INT NOT NULL,
  `filiere_id` INT NOT NULL,
  `semestre_id` INT NOT NULL,
  `annee_academique_id` INT NOT NULL,
  `note_classe` DECIMAL(5,2) DEFAULT 0.00,
  `note_examen` DECIMAL(5,2) DEFAULT 0.00,
  `note` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `deleted_at` DATETIME DEFAULT NULL,
  `date_saisie` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_etudiant_matiere_annee` (`etudiant_id`, `matiere_id`, `annee_academique_id`),
  FOREIGN KEY (`etudiant_id`) REFERENCES `etudiants`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`matiere_id`) REFERENCES `matieres`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`filiere_id`) REFERENCES `filieres`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`semestre_id`) REFERENCES `semestres`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`annee_academique_id`) REFERENCES `annees_academiques`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. Table Bulletins
CREATE TABLE IF NOT EXISTS `bulletins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `etudiant_id` INT NOT NULL,
  `annee_academique_id` INT NOT NULL,
  `moyenne_s1` DECIMAL(5,2) DEFAULT NULL,
  `moyenne_s2` DECIMAL(5,2) DEFAULT NULL,
  `moyenne_annuelle` DECIMAL(5,2) DEFAULT NULL,
  `mention` VARCHAR(50) DEFAULT NULL,
  `decision_jury` VARCHAR(100) DEFAULT NULL,
  `date_generation` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_bulletin_etudiant_annee` (`etudiant_id`, `annee_academique_id`),
  FOREIGN KEY (`etudiant_id`) REFERENCES `etudiants`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`annee_academique_id`) REFERENCES `annees_academiques`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12. Table Historique (Journal des actions)
CREATE TABLE IF NOT EXISTS `historique` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `utilisateur_type` ENUM('admin', 'etudiant', 'system') NOT NULL DEFAULT 'admin',
  `utilisateur_id` INT DEFAULT NULL,
  `utilisateur_nom` VARCHAR(150) NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `details` TEXT DEFAULT NULL,
  `ip` VARCHAR(45) DEFAULT '127.0.0.1',
  `date_action` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 13. Table Corbeille (Restauration & Suppression définitive)
CREATE TABLE IF NOT EXISTS `corbeille` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `table_origine` VARCHAR(50) NOT NULL,
  `id_origine` INT NOT NULL,
  `donnees_json` LONGTEXT NOT NULL,
  `supprime_par` VARCHAR(100) DEFAULT 'Admin',
  `date_suppression` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 14. Table Paramètres (Configuration globale)
CREATE TABLE IF NOT EXISTS `parametres` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `cle` VARCHAR(50) NOT NULL UNIQUE,
  `valeur` TEXT NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ========================================================
-- DONNÉES INITIALES (SEED DATA)
-- ========================================================

-- Administrateur par défaut (mot de passe: admin123)
INSERT INTO `administrateurs` (`id`, `nom`, `prenom`, `email`, `mot_de_passe`, `role`) VALUES
(1, 'Administrateur', 'Principal', 'admin@univ.com', '$2y$10$e8T3.X81993Ld1pU14XwS.10yQ2v5Z3d9k02kX13/q3J.x2v0m9s.', 'superadmin')
ON DUPLICATE KEY UPDATE `email`=`email`;

-- Paramètres Globaux
INSERT INTO `parametres` (`cle`, `valeur`, `description`) VALUES
('blocage_espace_etudiant', '0', '1 pour bloquer tout accès à l\'espace étudiant, 0 pour autoriser'),
('nom_universite', 'Université UniverGestion', 'Nom officiel de l\'établissement')
ON DUPLICATE KEY UPDATE `valeur`=VALUES(`valeur`);

-- Années Académiques
INSERT INTO `annees_academiques` (`id`, `libelle`, `est_active`) VALUES
(1, '2024-2025', 0),
(2, '2025-2026', 1)
ON DUPLICATE KEY UPDATE `libelle`=`libelle`;

-- Filières
INSERT INTO `filieres` (`id`, `code`, `nom`, `prix`) VALUES
(1, 'INFO-GL', 'Génie Logiciel & Systèmes', 650000.00),
(2, 'INFO-IG', 'Informatique de Gestion', 550000.00),
(3, 'DROIT-DA', 'Droit des Affaires', 480000.00)
ON DUPLICATE KEY UPDATE `code`=`code`;

-- Semestres
INSERT INTO `semestres` (`id`, `code`, `nom`) VALUES
(1, 'S1', 'Semestre 1'),
(2, 'S2', 'Semestre 2')
ON DUPLICATE KEY UPDATE `code`=`code`;

-- Matières
INSERT INTO `matieres` (`id`, `code`, `nom`, `filiere_id`, `semestre_id`, `professeur`, `type_ue`, `credit`, `support_cours`) VALUES
(1, 'ALG-101', 'Algorithmique & Structures de Données', 1, 1, 'Dr. Kouassi Marc', 'Majeure', 6, 'cours_algorithmique.pdf'),
(2, 'WEB-102', 'Développement Web PHP/MySQL', 1, 1, 'Prof. Diarra Ibrahim', 'Majeure', 6, 'cours_php_mysql.pdf'),
(3, 'BDD-201', 'Bases de Données Relationnelles', 1, 2, 'Dr. Traoré Aminata', 'Majeure', 6, 'cours_sql.pdf'),
(4, 'DROIT-101', 'Introduction au Droit Privé', 3, 1, 'Prof. Sawadogo Paul', 'Majeure', 6, 'cours_droit_prive.pdf')
ON DUPLICATE KEY UPDATE `code`=`code`;

-- Étudiants (mot de passe: etudiant123)
INSERT INTO `etudiants` (`id`, `matricule`, `nom`, `prenom`, `annee_academique_id`, `date_naissance`, `lieu_naissance`, `sexe`, `telephone`, `email`, `tuteur`, `mot_de_passe`, `statut`, `est_bloque`) VALUES
(1, 'ETU-2025-001', 'KOUAME', 'Jean-Paul', 2, '2002-05-14', 'Abidjan', 'M', '+225 0701020304', 'jean.kouame@univ.com', 'KOUAME Pierre', '$2y$10$e8T3.X81993Ld1pU14XwS.10yQ2v5Z3d9k02kX13/q3J.x2v0m9s.', 'actif', 0),
(2, 'ETU-2025-002', 'DIABATE', 'Fatoumata', 2, '2003-09-22', 'Bamako', 'F', '+223 76001122', 'fatoumata.diabate@univ.com', 'DIABATE Ousmane', '$2y$10$e8T3.X81993Ld1pU14XwS.10yQ2v5Z3d9k02kX13/q3J.x2v0m9s.', 'actif', 0)
ON DUPLICATE KEY UPDATE `matricule`=`matricule`;

-- Inscriptions
INSERT INTO `inscriptions` (`id`, `etudiant_id`, `filiere_id`, `annee_academique_id`, `statut`) VALUES
(1, 1, 1, 2, 'valide'),
(2, 2, 2, 2, 'valide')
ON DUPLICATE KEY UPDATE `statut`=`statut`;

-- Paiements
INSERT INTO `paiements` (`id`, `inscription_id`, `etudiant_id`, `montant`, `recu_num`) VALUES
(1, 1, 1, 350000.00, 'REC-2025-001'),
(2, 1, 1, 150000.00, 'REC-2025-002'),
(3, 2, 2, 300000.00, 'REC-2025-003')
ON DUPLICATE KEY UPDATE `recu_num`=`recu_num`;

-- Notes
INSERT INTO `notes` (`id`, `etudiant_id`, `matiere_id`, `filiere_id`, `semestre_id`, `annee_academique_id`, `note_classe`, `note_examen`, `note`) VALUES
(1, 1, 1, 1, 1, 2, 14.00, 15.00, 14.60),
(2, 1, 2, 1, 1, 2, 16.00, 16.00, 16.00),
(3, 1, 3, 1, 2, 2, 15.00, 15.00, 15.00)
ON DUPLICATE KEY UPDATE `note`=`note`;

-- Historique initial
INSERT INTO `historique` (`utilisateur_type`, `utilisateur_nom`, `action`, `details`) VALUES
('admin', 'Système', 'Initialisation', 'Base de données MySQL test_univ configurée et synchronisée avec WAMP');

SET FOREIGN_KEY_CHECKS=1;
