<?php
$current_page = basename($_SERVER['PHP_SELF']);
?>
<aside class="sidebar" id="sidebar">
    <div class="brand">
        <span class="brand-title">UNIVERGESTION</span>
        <span class="brand-sub">Espace Étudiant</span>
    </div>
    <nav class="nav-menu">
        <a href="profil.php" class="nav-item <?= $current_page == 'profil.php' ? 'active' : '' ?>">Mon profil</a>
        <a href="supports.php" class="nav-item <?= $current_page == 'supports.php' ? 'active' : '' ?>">Support de cours</a>
        <a href="bulletin.php" class="nav-item <?= $current_page == 'bulletin.php' ? 'active' : '' ?>">Bulletin</a>
        <a href="paiements.php" class="nav-item <?= $current_page == 'paiements.php' ? 'active' : '' ?>">Paiements</a>
        <a href="examen.php" class="nav-item <?= $current_page == 'examen.php' ? 'active' : '' ?>">Examen</a>
        <a href="programme.php" class="nav-item <?= $current_page == 'programme.php' ? 'active' : '' ?>">Programme</a>
    </nav>
    <div class="sidebar-footer">
        <a href="logout.php" class="btn btn-outline btn-block">Déconnexion</a>
    </div>
</aside>
