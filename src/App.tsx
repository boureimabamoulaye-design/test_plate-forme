import React, { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { AdminSidebar } from './components/AdminSidebar';
import { StudentSidebar } from './components/StudentSidebar';
import { LoginPortal } from './components/LoginPortal';

import { DashboardView } from './components/DashboardView';
import { EtudiantsView } from './components/EtudiantsView';
import { FilieresView } from './components/FilieresView';
import { SemestresView } from './components/SemestresView';
import { MatieresView } from './components/MatieresView';
import { PaiementsView } from './components/PaiementsView';
import { ReinscriptionView } from './components/ReinscriptionView';
import { NotesView } from './components/NotesView';
import { HistoriqueView } from './components/HistoriqueView';
import { AdministrateursView } from './components/AdministrateursView';
import { AnneesView } from './components/AnneesView';
import { CorbeilleView } from './components/CorbeilleView';

import { StudentSpace } from './components/StudentSpace';
import { AdminUser } from './types';
import { ToastProvider } from './context/ToastContext';

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

function AppContent() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activeSpace, setActiveSpace] = useState<'admin' | 'student'>('admin');
  const [adminTab, setAdminTab] = useState<string>('dashboard');
  const [studentTab, setStudentTab] = useState<string>('profil');

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });

  const handleToggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  // Admin User State
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  // Check Session on mount - Default to false so user lands on Login Portal first!
  useEffect(() => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('student_token');
    setIsAuthenticated(false);
    setAdminUser(null);
  }, []);

  const handleAdminLoginSuccess = (user: AdminUser) => {
    setAdminUser(user);
    setIsAuthenticated(true);
    setActiveSpace('admin');
  };

  const handleStudentLoginSuccess = () => {
    setIsAuthenticated(true);
    setActiveSpace('student');
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('student_token');
    setAdminUser(null);
    setIsAuthenticated(false);
  };

  // Determine current page title
  const getPageTitle = () => {
    if (activeSpace === 'admin') {
      const titles: Record<string, string> = {
        dashboard: 'Tableau de Bord',
        etudiants: 'Gestion des Étudiants',
        filieres: 'Gestion des Filières',
        semestres: 'Gestion des Semestres',
        matieres: 'Matières & Supports',
        paiements: 'Paiements & Suivi Financier',
        reinscription: 'Réinscription Académique',
        notes: 'Saisie des Notes',
        historique: 'Journal d\'Historique',
        administrateurs: 'Administrateurs Système',
        annees: 'Années Académiques',
        corbeille: 'Corbeille de Recyclage'
      };
      return titles[adminTab] || 'Administration';
    } else {
      const titles: Record<string, string> = {
        profil: 'Mon Profil Étudiant',
        supports: 'Supports de Cours',
        bulletin: 'Mon Bulletin de Notes',
        paiements: 'Mon Historique de Paiements',
        examen: 'Résultats des Examens',
        programme: 'Programme de Formation'
      };
      return titles[studentTab] || 'Espace Étudiant';
    }
  };

  // IF NOT AUTHENTICATED -> SHOW LOGIN PORTAL FIRST!
  if (!isAuthenticated) {
    return (
      <LoginPortal
        onAdminLoginSuccess={handleAdminLoginSuccess}
        onStudentLoginSuccess={handleStudentLoginSuccess}
      />
    );
  }

  return (
    <div className="app-container">
      {/* Mobile Sidebar Backdrop Overlay */}
      {mobileSidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar depending on active space */}
      {activeSpace === 'admin' ? (
        <AdminSidebar
          currentTab={adminTab}
          setCurrentTab={setAdminTab}
          isOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
          onLogout={handleLogout}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebarCollapse}
        />
      ) : (
        <StudentSidebar
          currentTab={studentTab}
          setCurrentTab={setStudentTab}
          isOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
          onLogout={handleLogout}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebarCollapse}
        />
      )}

      {/* Main App Content Wrapper */}
      <div className={`main-wrapper ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <TopBar
          activeSpace={activeSpace}
          pageTitle={getPageTitle()}
          userName={activeSpace === 'admin' ? (adminUser ? `${adminUser.nom}` : 'Admin') : 'Étudiant'}
          onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          onLogout={handleLogout}
        />

        <main className="content-body">
          {activeSpace === 'admin' ? (
            <>
              {adminTab === 'dashboard' && <DashboardView />}
              {adminTab === 'etudiants' && <EtudiantsView />}
              {adminTab === 'filieres' && <FilieresView />}
              {adminTab === 'semestres' && <SemestresView />}
              {adminTab === 'matieres' && <MatieresView />}
              {adminTab === 'paiements' && <PaiementsView />}
              {adminTab === 'reinscription' && <ReinscriptionView />}
              {adminTab === 'notes' && <NotesView />}
              {adminTab === 'historique' && <HistoriqueView />}
              {adminTab === 'administrateurs' && <AdministrateursView />}
              {adminTab === 'annees' && <AnneesView />}
              {adminTab === 'corbeille' && <CorbeilleView />}
            </>
          ) : (
            <StudentSpace currentTab={studentTab} onLogout={handleLogout} />
          )}
        </main>
      </div>
    </div>
  );
}
