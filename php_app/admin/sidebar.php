<?php
$current_page = basename($_SERVER['PHP_SELF']);
?>
<aside class="sidebar" id="sidebar">
    <div class="brand">
        <span class="brand-title">UNIVERGESTION</span>
        <span class="brand-sub">Administration</span>
    </div>
    <nav class="nav-menu">
        <a href="index.php" class="nav-item <?= $current_page == 'index.php' ? 'active' : '' ?>">Dashboard</a>
        <a href="etudiants.php" class="nav-item <?= $current_page == 'etudiants.php' ? 'active' : '' ?>">Étudiants</a>
        <a href="filieres.php" class="nav-item <?= $current_page == 'filieres.php' ? 'active' : '' ?>">Filières</a>
        <a href="semestres.php" class="nav-item <?= $current_page == 'semestres.php' ? 'active' : '' ?>">Semestres</a>
        <a href="matieres.php" class="nav-item <?= $current_page == 'matieres.php' ? 'active' : '' ?>">Matières</a>
        <a href="paiements.php" class="nav-item <?= $current_page == 'paiements.php' ? 'active' : '' ?>">Paiements</a>
        <a href="reinscription.php" class="nav-item <?= $current_page == 'reinscription.php' ? 'active' : '' ?>">Réinscription</a>
        <a href="notes.php" class="nav-item <?= $current_page == 'notes.php' ? 'active' : '' ?>">Saisie des notes</a>
        <a href="historique.php" class="nav-item <?= $current_page == 'historique.php' ? 'active' : '' ?>">Historique</a>
        <a href="administrateurs.php" class="nav-item <?= $current_page == 'administrateurs.php' ? 'active' : '' ?>">Administrateurs</a>
        <a href="annees.php" class="nav-item <?= $current_page == 'annees.php' ? 'active' : '' ?>">Années académiques</a>
        <a href="corbeille.php" class="nav-item <?= $current_page == 'corbeille.php' ? 'active' : '' ?>">Corbeille</a>
    </nav>
    <div class="sidebar-footer">
        <a href="logout.php" class="btn btn-outline btn-block">Déconnexion</a>
    </div>
</aside>
