<?php
/**
 * UNIVERGESTION - Espace Admin : Dashboard
 */
require_once __DIR__ . '/../helpers.php';
check_admin();

// Métriques
$total_etudiants = $pdo->query("SELECT COUNT(*) FROM etudiants WHERE deleted_at IS NULL")->fetchColumn();
$total_paiements = $pdo->query("SELECT COALESCE(SUM(montant), 0) FROM paiements WHERE deleted_at IS NULL")->fetchColumn();
$total_matieres = $pdo->query("SELECT COUNT(*) FROM matieres WHERE deleted_at IS NULL")->fetchColumn();
$total_filieres = $pdo->query("SELECT COUNT(*) FROM filieres WHERE deleted_at IS NULL")->fetchColumn();

// Dernières actions
$actions = $pdo->query("SELECT * FROM historique ORDER BY date_action DESC LIMIT 10")->fetchAll();
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>UNIVERGESTION - Tableau de Bord Administration</title>
    <link rel="stylesheet" href="../assets/style.css">
</head>
<body>
<div class="app-layout">
    <?php include __DIR__ . '/sidebar.php'; ?>
    <main class="main-content">
        <header class="header">
            <h2>Tableau de Bord Administration</h2>
            <span class="user-badge">Connecté : <?= e($_SESSION['admin_nom'] ?? 'Admin') ?></span>
        </header>

        <div class="metrics-grid">
            <div class="metric-card">
                <div class="metric-title">Total Étudiants</div>
                <div class="metric-value"><?= number_format($total_etudiants) ?></div>
            </div>
            <div class="metric-card">
                <div class="metric-title">Total Paiements Encaisés</div>
                <div class="metric-value"><?= number_format($total_paiements, 0, ',', ' ') ?> FCFA</div>
            </div>
            <div class="metric-card">
                <div class="metric-title">Total Matières</div>
                <div class="metric-value"><?= number_format($total_matieres) ?></div>
            </div>
            <div class="metric-card">
                <div class="metric-title">Total Filières</div>
                <div class="metric-value"><?= number_format($total_filieres) ?></div>
            </div>
        </div>

        <div class="card margin-top">
            <h3>Dernières Actions Effectuées</h3>
            <table class="table">
                <thead>
                    <tr>
                        <th>Date & Heure</th>
                        <th>Utilisateur</th>
                        <th>Type</th>
                        <th>Action</th>
                        <th>Détails</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($actions as $act): ?>
                    <tr>
                        <td><?= e($act['date_action']) ?></td>
                        <td><?= e($act['utilisateur_nom']) ?></td>
                        <td><span class="badge badge-blue"><?= e($act['utilisateur_type']) ?></span></td>
                        <td><strong><?= e($act['action']) ?></strong></td>
                        <td><?= e($act['details']) ?></td>
                    </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </main>
</div>
</body>
</html>
