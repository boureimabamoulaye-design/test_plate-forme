import React from 'react';
import { Menu, Shield, User, LogOut, Database } from 'lucide-react';

interface TopBarProps {
  activeSpace: 'admin' | 'student';
  pageTitle: string;
  userName: string;
  onToggleMobileSidebar: () => void;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSpace,
  pageTitle,
  userName,
  onToggleMobileSidebar,
  onLogout
}) => {
  const handleExportZip = () => {
    window.open('/api/export-php-zip', '_blank');
  };

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <button className="mobile-toggle" onClick={onToggleMobileSidebar} title="Menu">
          <Menu size={20} />
        </button>
        <h1 className="page-title">{pageTitle}</h1>
      </div>

      <div className="top-bar-right">
        {/* Authenticated Space Role Indicator Badge */}
        <div className="authenticated-space-badge">
          {activeSpace === 'admin' ? (
            <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px' }}>
              <Shield size={13} />
              <span className="hide-mobile">Espace Admin</span>
            </span>
          ) : (
            <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px' }}>
              <User size={13} />
              <span className="hide-mobile">Espace Étudiant</span>
            </span>
          )}
        </div>

        {/* Export MySQL Dump Button for WAMP Server */}
        {activeSpace === 'admin' && (
          <a
            href="/api/admin/export-mysql"
            download="univ_wamp_database.sql"
            className="btn btn-primary btn-sm"
            title="Télécharger le fichier .sql compatible WAMP Server / MySQL / phpMyAdmin"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Database size={14} />
            <span className="hide-mobile">Base MySQL (WAMP)</span>
          </a>
        )}

        {/* User Badge */}
        <div className="user-profile-badge">
          <div className="avatar">
            {userName.charAt(0).toUpperCase()}
          </div>
          <span className="hide-mobile">{userName}</span>
        </div>

        {/* Logout Button */}
        <button
          onClick={onLogout}
          className="btn btn-secondary btn-sm logout-btn"
          style={{ borderRadius: 20 }}
          title="Se déconnecter"
        >
          <LogOut size={14} />
          <span className="hide-mobile">Déconnexion</span>
        </button>
      </div>
    </header>
  );
};

