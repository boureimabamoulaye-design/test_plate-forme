import React, { useState, useEffect } from 'react';
import { Lock, User, ShieldCheck, LogIn, GraduationCap, AlertCircle } from 'lucide-react';
import { Filiere, AdminUser } from '../types';

interface LoginPortalProps {
  onAdminLoginSuccess: (user: AdminUser) => void;
  onStudentLoginSuccess: () => void;
}

export const LoginPortal: React.FC<LoginPortalProps> = ({
  onAdminLoginSuccess,
  onStudentLoginSuccess,
}) => {
  const [role, setRole] = useState<'admin' | 'student'>('admin');

  // Admin states
  const [adminEmail, setAdminEmail] = useState('admin@univ.com');
  const [adminPassword, setAdminPassword] = useState('admin123');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  // Student states
  const [filieresList, setFilieresList] = useState<Filiere[]>([]);
  const [loginFiliereId, setLoginFiliereId] = useState('');
  const [loginMatricule, setLoginMatricule] = useState('ETU-2025-001');
  const [studentPassword, setStudentPassword] = useState('etudiant123');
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
      <div className="login-portal-card">
        {/* Portal Branding */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            style={{
              width: 52,
              height: 52,
              background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
              color: '#ffffff',
              borderRadius: 18,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
              fontWeight: 800,
              fontSize: 22,
              boxShadow: '0 8px 16px rgba(37, 99, 235, 0.25)',
            }}
          >
            U
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.5px' }}>
            UNIVERGESTION
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: 500 }}>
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
            <ShieldCheck size={16} />
            <span>Administration</span>
          </button>
          <button
            type="button"
            className={`login-role-tab ${role === 'student' ? 'active' : ''}`}
            onClick={() => setRole('student')}
          >
            <GraduationCap size={16} />
            <span>Espace Étudiant</span>
          </button>
        </div>

        {/* ADMIN FORM */}
        {role === 'admin' && (
          <form onSubmit={handleAdminSubmit}>
            {adminError && (
              <div
                style={{
                  padding: 12,
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fca5a5',
                  borderRadius: 12,
                  marginBottom: 18,
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertCircle size={16} />
                <span>{adminError}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Administrateur *</label>
              <input
                type="email"
                required
                className="form-input"
                placeholder="admin@univ.com"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mot de Passe *</label>
              <input
                type="password"
                required
                className="form-input"
                placeholder="••••••••"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={adminLoading}
              className="btn btn-primary btn-block"
              style={{ marginTop: 22, paddingTop: 12, paddingBottom: 12 }}
            >
              <LogIn size={18} />
              <span>{adminLoading ? 'Connexion en cours...' : 'Se Connecter à L\'Administration'}</span>
            </button>

            <div
              style={{
                marginTop: 20,
                padding: '10px 14px',
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                fontSize: 12,
                color: '#64748b',
                textAlign: 'center',
              }}
            >
              Compte Démo Admin : <strong>admin@univ.com</strong> / <strong>admin123</strong>
            </div>
          </form>
        )}

        {/* STUDENT FORM */}
        {role === 'student' && (
          <form onSubmit={handleStudentSubmit}>
            {studentError && (
              <div
                style={{
                  padding: 12,
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fca5a5',
                  borderRadius: 12,
                  marginBottom: 18,
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertCircle size={16} />
                <span>{studentError}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Filière d'Étude *</label>
              <select
                className="form-select"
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

            <div className="form-group">
              <label className="form-label">Matricule Étudiant *</label>
              <input
                type="text"
                required
                className="form-input"
                placeholder="ETU-2025-001"
                value={loginMatricule}
                onChange={(e) => setLoginMatricule(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mot de Passe *</label>
              <input
                type="password"
                required
                className="form-input"
                placeholder="••••••••"
                value={studentPassword}
                onChange={(e) => setStudentPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={studentLoading}
              className="btn btn-primary btn-block"
              style={{ marginTop: 22, paddingTop: 12, paddingBottom: 12 }}
            >
              <User size={18} />
              <span>{studentLoading ? 'Connexion en cours...' : 'Accéder à Mon Espace Étudiant'}</span>
            </button>

            <div
              style={{
                marginTop: 20,
                padding: '10px 14px',
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                fontSize: 12,
                color: '#64748b',
                textAlign: 'center',
              }}
            >
              Compte Démo Étudiant : <strong>ETU-2025-001</strong> / <strong>etudiant123</strong>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
