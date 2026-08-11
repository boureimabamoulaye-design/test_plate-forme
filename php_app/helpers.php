<?php
/**
 * UNIVERGESTION - Helper Functions
 * Fonctions utilitaires, Sécurité CSRF/XSS, Audit Trail & Management
 */

require_once __DIR__ . '/config.php';

// Échappement XSS
function e(?string $str): string {
    return htmlspecialchars($str ?? '', ENT_QUOTES, 'UTF-8');
}

// Génération de jeton CSRF
function generate_csrf_token(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

// Vérification du jeton CSRF
function verify_csrf_token(?string $token): bool {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token ?? '');
}

// Contrôle d'accès Administration
function check_admin() {
    if (empty($_SESSION['admin_logged_in'])) {
        header('Location: ../admin/login.php');
        exit();
    }
}

// Contrôle d'accès Étudiant
function check_etudiant(PDO $pdo) {
    if (empty($_SESSION['etudiant_logged_in'])) {
        header('Location: ../student/login.php');
        exit();
    }

    // Vérification du blocage général ou individuel
    $stmtParam = $pdo->query("SELECT valeur FROM parametres WHERE cle = 'blocage_espace_etudiant'");
    $globalBlock = $stmtParam->fetchColumn();

    if ($globalBlock === '1') {
        session_destroy();
        header('Location: ../student/login.php?error=L\'espace étudiant est temporairement bloqué par l\'administration.');
        exit();
    }

    $stmtEtu = $pdo->prepare("SELECT est_bloque FROM etudiants WHERE id = ?");
    $stmtEtu->execute([$_SESSION['etudiant_id']]);
    $isBlocked = $stmtEtu->fetchColumn();

    if ($isBlocked == 1) {
        session_destroy();
        header('Location: ../student/login.php?error=Votre compte étudiant a été bloqué par l\'administration.');
        exit();
    }
}

// Journalisation de l'historique
function add_history(PDO $pdo, string $user_type, ?int $user_id, string $user_nom, string $action, string $details = '') {
    $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
    $stmt = $pdo->prepare("INSERT INTO historique (utilisateur_type, utilisateur_id, utilisateur_nom, action, details, ip) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->execute([$user_type, $user_id, $user_nom, $action, $details, $ip]);
}

// Déplacement vers la corbeille (Soft Delete)
function move_to_trash(PDO $pdo, string $table, int $id, string $deleted_by) {
    $stmtFetch = $pdo->prepare("SELECT * FROM `$table` WHERE id = ?");
    $stmtFetch->execute([$id]);
    $data = $stmtFetch->fetch();

    if ($data) {
        $json = json_encode($data, JSON_UNESCAPED_UNICODE);
        $stmtTrash = $pdo->prepare("INSERT INTO corbeille (table_origine, id_origine, donnees_json, supprime_par) VALUES (?, ?, ?, ?)");
        $stmtTrash->execute([$table, $id, $json, $deleted_by]);

        // Marquage deleted_at s'il existe
        try {
            $stmtMark = $pdo->prepare("UPDATE `$table` SET deleted_at = NOW() WHERE id = ?");
            $stmtMark->execute([$id]);
        } catch (\PDOException $e) {
            // Si la table n'a pas de colonne deleted_at, suppression directe
            $stmtDel = $pdo->prepare("DELETE FROM `$table` WHERE id = ?");
            $stmtDel->execute([$id]);
        }
    }
}

// Calcul des mentions universitaires
function get_mention(float $moyenne): string {
    if ($moyenne >= 16) return 'Très Bien';
    if ($moyenne >= 14) return 'Bien';
    if ($moyenne >= 12) return 'Assez Bien';
    if ($moyenne >= 10) return 'Passable';
    return 'Ajourné';
}

// Calcul de décision du jury
function get_decision(float $moyenne): string {
    return ($moyenne >= 10.00) ? 'Admis' : 'Ajourné';
}
