import React, { useState, useEffect } from 'react';
import { Lock, User, ShieldCheck, LogIn, GraduationCap, AlertCircle } from 'lucide-react';
import { Filiere, AdminUser } from '../types';
import campusBg from '../assets/images/campus_login_bg_1786668107952.jpg';
import { useToast } from '../context/ToastContext';

interface LoginPortalProps {
  onAdminLoginSuccess: (user: AdminUser) => void;
  onStudentLoginSuccess: () => void;
}

export const LoginPortal: React.FC<LoginPortalProps> = ({
  onAdminLoginSuccess,
  onStudentLoginSuccess,
}) => {
  const { toast } = useToast();
  const [role, setRole] = useState<'admin' | 'student'>('admin');

  // Admin states
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  // Student states
  const [filieresList, setFilieresList] = useState<Filiere[]>([]);
  const [loginFiliereId, setLoginFiliereId] = useState('');
  const [loginMatricule, setLoginMatricule] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentError, setStudentError] = useState('');
  const [studentLoading, setStudentLoading] = useState(false);

  useEffect(() => {
    // Fetch filieres for student dropdown
    fetch('/api/admin/filieres')
      .then((res) => res.json())
      .then((json) => {
        if (Array.isArray(json)) {
          setFilieresList(json);
          if (json.length > 0) setLoginFiliereId(String(json[0].id));
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    setAdminLoading(true);

    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, password: adminPassword }),
      });

      const json = await res.json();
      if (json.success) {
        localStorage.setItem('admin_token', json.token);
        toast.success(`Bienvenue dans l'espace d'administration, ${json.user?.nom || 'Admin'} !`, 'Connexion Réussie');
        onAdminLoginSuccess(json.user);
      } else {
        setAdminError(json.error || 'Identifiants administrateur incorrects.');
      }
    } catch {
      setAdminError('Erreur de connexion au serveur.');
    } finally {
      setAdminLoading(false);
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError('');
    setStudentLoading(true);

    try {
      const res = await fetch('/api/auth/student-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filiere_id: loginFiliereId,
          matricule: loginMatricule,
          password: studentPassword,
        }),
      });

      const json = await res.json();
      if (json.success) {
        localStorage.setItem('student_token', json.token);
        toast.success('Bienvenue dans votre Espace Étudiant !', 'Connexion Réussie');
        onStudentLoginSuccess();
      } else {
        setStudentError(json.error || 'Identifiants étudiant incorrects.');
      }
    } catch {
      setStudentError('Erreur de connexion au serveur.');
    } finally {
      setStudentLoading(false);
    }
  };

  return (
    <div className="login-portal-wrapper">
      {/* Background Campus Image with Overlay */}
      <div className="login-bg-overlay">
        <img
          src={campusBg}
          alt="Campus Universitaire"
          className="login-bg-image"
          referrerPolicy="no-referrer"
        />
        <div className="login-bg-backdrop" />
      </div>

      <div className="login-portal-card">
        {/* Portal Branding */}
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <div
            style={{
              width: 40,
              height: 40,
              background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
              color: '#ffffff',
              borderRadius: 12,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 8,
              fontWeight: 800,
              fontSize: 18,
              boxShadow: '0 6px 14px rgba(37, 99, 235, 0.25)',
            }}
          >
            U
          </div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.4px', margin: 0 }}>
            UNIVERGESTION
          </h1>
          <p style={{ fontSize: 11.5, color: '#64748b', marginTop: 2, fontWeight: 500 }}>
            Portail Académique & Gestion Universitaire
          </p>
        </div>

        {/* Role Selector Tabs (Rounded Pills) */}
        <div className="login-role-tabs">
          <button
            type="button"
            className={`login-role-tab ${role === 'admin' ? 'active' : ''}`}
            onClick={() => setRole('admin')}
          >
            <ShieldCheck size={14} />
            <span>Administration</span>
          </button>
          <button
            type="button"
            className={`login-role-tab ${role === 'student' ? 'active' : ''}`}
            onClick={() => setRole('student')}
          >
            <GraduationCap size={14} />
            <span>Espace Étudiant</span>
          </button>
        </div>

        {/* ADMIN FORM */}
        {role === 'admin' && (
          <form onSubmit={handleAdminSubmit}>
            {adminError && (
              <div
                style={{
                  padding: '8px 10px',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fca5a5',
                  borderRadius: 10,
                  marginBottom: 12,
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <AlertCircle size={14} />
                <span>{adminError}</span>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 8 }}>
              <label className="form-label" style={{ fontSize: 11.5 }}>Email Administrateur *</label>
              <input
                type="email"
                required
                className="form-input"
                style={{ height: 36, fontSize: 12.5, padding: '6px 10px' }}
                placeholder="admin@univ.com"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 8 }}>
              <label className="form-label" style={{ fontSize: 11.5 }}>Mot de Passe *</label>
              <input
                type="password"
                required
                className="form-input"
                style={{ height: 36, fontSize: 12.5, padding: '6px 10px' }}
                placeholder="••••••••"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={adminLoading}
              className="btn btn-primary btn-block"
              style={{ marginTop: 14, height: 38, fontSize: 12.5 }}
            >
              <LogIn size={15} />
              <span>{adminLoading ? 'Connexion...' : 'Se Connecter'}</span>
            </button>
          </form>
        )}

        {/* STUDENT FORM */}
        {role === 'student' && (
          <form onSubmit={handleStudentSubmit}>
            {studentError && (
              <div
                style={{
                  padding: '8px 10px',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fca5a5',
                  borderRadius: 10,
                  marginBottom: 12,
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <AlertCircle size={14} />
                <span>{studentError}</span>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 8 }}>
              <label className="form-label" style={{ fontSize: 11.5 }}>Filière d'Étude *</label>
              <select
                className="form-select"
                style={{ height: 36, fontSize: 12.5, padding: '6px 10px' }}
                value={loginFiliereId}
                onChange={(e) => setLoginFiliereId(e.target.value)}
              >
                {filieresList.length === 0 ? (
                  <option value="">Chargement des filières...</option>
                ) : (
                  filieresList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} - {f.nom}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 8 }}>
              <label className="form-label" style={{ fontSize: 11.5 }}>Matricule Étudiant *</label>
              <input
                type="text"
                required
                className="form-input"
                style={{ height: 36, fontSize: 12.5, padding: '6px 10px' }}
                placeholder="Ex: ETU-2025-001"
                value={loginMatricule}
                onChange={(e) => setLoginMatricule(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 8 }}>
              <label className="form-label" style={{ fontSize: 11.5 }}>Mot de Passe *</label>
              <input
                type="password"
                required
                className="form-input"
                style={{ height: 36, fontSize: 12.5, padding: '6px 10px' }}
                placeholder="••••••••"
                value={studentPassword}
                onChange={(e) => setStudentPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={studentLoading}
              className="btn btn-primary btn-block"
              style={{ marginTop: 14, height: 38, fontSize: 12.5 }}
            >
              <User size={15} />
              <span>{studentLoading ? 'Connexion...' : 'Accéder à Mon Espace'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
