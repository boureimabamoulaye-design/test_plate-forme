import React from 'react';
import {
  User,
  FileText,
  Award,
  CreditCard,
  CheckSquare,
  BookOpen,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

interface StudentSidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({
  currentTab,
  setCurrentTab,
  isOpen,
  onClose,
  onLogout,
  isCollapsed,
  onToggleCollapse
}) => {
  const navItems = [
    { id: 'profil', label: 'Mon profil', icon: User },
    { id: 'supports', label: 'Support de cours', icon: FileText },
    { id: 'bulletin', label: 'Bulletin', icon: Award },
    { id: 'paiements', label: 'Paiements', icon: CreditCard },
    { id: 'examen', label: 'Examen', icon: CheckSquare },
    { id: 'programme', label: 'Programme', icon: BookOpen },
  ];

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''} ${isCollapsed ? 'collapsed' : ''}`} id="sidebar">
      <div className="sidebar-header" style={{ position: 'relative' }}>
        <div className="brand-logo" title="UNIVERGESTION ESPACE ÉTUDIANT">
          <div className="brand-icon">U</div>
          {!isCollapsed && (
            <div className="brand-text">
              <span className="brand-title">UNIVERGESTION</span>
              <span className="brand-subtitle">ESPACE ÉTUDIANT</span>
            </div>
          )}
        </div>

        {/* Collapse / Expand Toggle Button for Desktop */}
        <button
          onClick={onToggleCollapse}
          className="sidebar-toggle-btn hide-mobile"
          title={isCollapsed ? "Agrandir le menu" : "Réduire le menu (Logos uniquement)"}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        {/* Mobile Close Button */}
        <button
          onClick={onClose}
          className="sidebar-mobile-close-btn show-mobile"
          title="Fermer le menu"
          aria-label="Fermer le menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {!isCollapsed && <div className="nav-section-title">Espace Personnel</div>}
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <a
              key={item.id}
              onClick={() => {
                setCurrentTab(item.id);
                onClose();
              }}
              title={item.label}
              className={`nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-link-icon">
                <Icon size={18} />
              </span>
              {!isCollapsed && <span>{item.label}</span>}
            </a>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button
          onClick={onLogout}
          className="btn btn-secondary btn-block"
          title="Se déconnecter"
        >
          <LogOut size={16} />
          {!isCollapsed && <span>Déconnexion</span>}
        </button>
      </div>
    </aside>
  );
};

