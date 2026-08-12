import React, { useEffect, useState } from 'react';
import {
  User,
  FileText,
  Award,
  CreditCard,
  CheckSquare,
  BookOpen,
  Lock,
  Printer,
  Download,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  Filter,
  X
} from 'lucide-react';
import { Filiere } from '../types';

interface StudentSpaceProps {
  currentTab: string;
  onLogout: () => void;
}

export const StudentSpace: React.FC<StudentSpaceProps> = ({ currentTab, onLogout }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('student_token'));
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Login form states
  const [loginFiliereId, setLoginFiliereId] = useState('');
  const [loginMatricule, setLoginMatricule] = useState('ETU-2025-001');
  const [loginPassword, setLoginPassword] = useState('etudiant123');
  const [filieresList, setFilieresList] = useState<Filiere[]>([]);

  // Student Data States
  const [profileData, setProfileData] = useState<any>(null);
  const [supportsData, setSupportsData] = useState<any[]>([]);
  const [bulletinData, setBulletinData] = useState<any>(null);
  const [paiementsData, setPaiementsData] = useState<any[]>([]);
  const [examenData, setExamenData] = useState<any>(null);
  const [programmeData, setProgrammeData] = useState<any>(null);

  // Semestre Filter State
  const [semestresList, setSemestresList] = useState<any[]>([]);
  const [selectedSemestre, setSelectedSemestre] = useState<string>('ALL');

  // Password change form
  const [newPassword, setNewPassword] = useState('');
  const [passSuccess, setPassSuccess] = useState(false);
  const [passError, setPassError] = useState('');

  // Profile Edit form
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileFormData, setProfileFormData] = useState({
    date_naissance: '',
    lieu_naissance: '',
    sexe: 'M',
    telephone: '',
    email: '',
    tuteur: ''
  });

  useEffect(() => {
    if (profileData?.student) {
      setProfileFormData({
        date_naissance: profileData.student.date_naissance || '',
        lieu_naissance: profileData.student.lieu_naissance || '',
        sexe: profileData.student.sexe || 'M',
        telephone: profileData.student.telephone || '',
        email: profileData.student.email || '',
        tuteur: profileData.student.tuteur || ''
      });
    }
  }, [profileData]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess(false);
    setProfileError('');
    try {
      const res = await fetch('/api/student/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(profileFormData)
      });
      const json = await res.json();
      if (json.success) {
        setProfileSuccess(true);
        setShowEditProfileModal(false);
        if (token) loadAllStudentData(token);
      } else {
        setProfileError(json.error || 'Erreur lors de la mise à jour.');
      }
    } catch (err) {
      console.error(err);
      setProfileError('Erreur de connexion.');
    }
  };

  const fetchSemestres = async () => {
    try {
      const res = await fetch('/api/admin/semestres');
      const json = await res.json();
      setSemestresList(json);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFilieresForLogin = async () => {
    try {
      const res = await fetch('/api/admin/filieres');
      const json = await res.json();
      setFilieresList(json);
      if (json.length > 0) setLoginFiliereId(String(json[0].id));
    } catch (err) {
      console.error(err);
    }
  };

  const verifySession = async () => {
    const storedToken = localStorage.getItem('student_token');
    if (!storedToken) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${storedToken}` }
      });
      const json = await res.json();
      if (json.authenticated && json.user.type === 'etudiant') {
        setToken(storedToken);
        loadAllStudentData(storedToken);
      } else {
        localStorage.removeItem('student_token');
        setToken(null);
        setErrorMsg(json.error || '');
      }
    } catch {
      localStorage.removeItem('student_token');
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  const loadAllStudentData = async (authToken: string) => {
    const headers = { Authorization: `Bearer ${authToken}` };
    try {
      const [resProf, resSupp, resBull, resPai, resEx, resProg] = await Promise.all([
        fetch('/api/student/profil', { headers }),
        fetch('/api/student/supports', { headers }),
        fetch('/api/student/bulletin', { headers }),
        fetch('/api/student/paiements', { headers }),
        fetch('/api/student/examen', { headers }),
        fetch('/api/student/programme', { headers })
      ]);

      setProfileData(await resProf.json());
      setSupportsData(await resSupp.json());
      setBulletinData(await resBull.json());
      setPaiementsData(await resPai.json());
      setExamenData(await resEx.json());
      setProgrammeData(await resProg.json());
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFilieresForLogin();
    fetchSemestres();
    verifySession();
  }, []);

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/student-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filiere_id: loginFiliereId,
          matricule: loginMatricule,
          password: loginPassword
        })
      });

      const json = await res.json();
      if (json.success) {
        localStorage.setItem('student_token', json.token);
        setToken(json.token);
        loadAllStudentData(json.token);
      } else {
        setErrorMsg(json.error || 'Identifiants incorrects.');
      }
    } catch (err) {
      setErrorMsg('Erreur de connexion au serveur.');
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassSuccess(false);
    setPassError('');

    if (newPassword.length < 6 || newPassword.length > 10) {
      setPassError('Le mot de passe doit comporter entre 6 et 10 caractères.');
      return;
    }

    try {
      const res = await fetch('/api/student/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ new_password: newPassword })
      });

      const json = await res.json();
      if (json.success) {
        setPassSuccess(true);
        setNewPassword('');
      } else {
        setPassError(json.error || 'Erreur lors de la modification.');
      }
    } catch (err) {
      setPassError('Erreur serveur.');
    }
  };

  const availableSemestres = semestresList.length > 0 ? semestresList : [
    { id: 1, code: 'S1', nom: 'Semestre 1' },
    { id: 2, code: 'S2', nom: 'Semestre 2' },
    { id: 3, code: 'S3', nom: 'Semestre 3' },
    { id: 4, code: 'S4', nom: 'Semestre 4' },
    { id: 5, code: 'S5', nom: 'Semestre 5' },
    { id: 6, code: 'S6', nom: 'Semestre 6' }
  ];

  const renderSemesterFilter = () => (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius: 12,
      padding: '12px 18px',
      marginBottom: 20,
      border: '1px solid #cbd5e1',
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 12
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ padding: 6, backgroundColor: '#eff6ff', borderRadius: 8, color: '#2563eb', display: 'flex' }}>
          <Filter size={18} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Filtrer par Semestre</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Sélectionnez un semestre pour restreindre l'affichage</div>
        </div>
      </div>
      <div style={{ minWidth: 220 }}>
        <select
          className="form-select"
          style={{ margin: 0, padding: '8px 14px', fontSize: 13, fontWeight: 700, borderColor: '#2563eb', color: '#1e293b' }}
          value={selectedSemestre}
          onChange={(e) => setSelectedSemestre(e.target.value)}
        >
          <option value="ALL">🎓 Tous les semestres</option>
          {availableSemestres.map((s: any) => (
            <option key={s.id || s.code} value={s.code}>
              {s.code} - {s.nom}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  // IF NOT LOGGED IN -> Show Student Login Form
  if (!token) {
    return (
      <div style={{ maxWidth: 440, margin: '60px auto' }}>
        <div className="card">
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{
              width: 48,
              height: 48,
              backgroundColor: '#eff6ff',
              color: '#2563eb',
              borderRadius: '50%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12
            }}>
              <User size={24} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800 }}>Connexion Étudiant</h2>
            <p style={{ fontSize: 13, color: '#64748b' }}>Saisissez votre filière, matricule et mot de passe.</p>
          </div>

          {errorMsg && (
            <div style={{
              padding: 12,
              backgroundColor: '#fef2f2',
              color: '#dc2626',
              border: '1px solid #fca5a5',
              borderRadius: 8,
              marginBottom: 16,
              fontSize: 13,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}>
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleStudentLogin}>
            <div className="form-group">
              <label className="form-label">Filière *</label>
              <select
                className="form-select"
                value={loginFiliereId}
                onChange={(e) => setLoginFiliereId(e.target.value)}
              >
                {filieresList.map(f => (
                  <option key={f.id} value={f.id}>{f.code} - {f.nom}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Matricule Étudiant *</label>
              <input
                type="text"
                required
                placeholder="ETU-2025-001"
                className="form-input"
                value={loginMatricule}
                onChange={(e) => setLoginMatricule(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mot de passe *</label>
              <input
                type="password"
                required
                className="form-input"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 20 }}>
              Accéder à Mon Espace
            </button>
          </form>

          <div style={{ marginTop: 20, textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>
            Comptes de démonstration : ETU-2025-001 / etudiant123
          </div>
        </div>
      </div>
    );
  }

  // LOGGED IN STUDENT VIEWS
  return (
    <div>
      {/* 1. Mon Profil */}
      {currentTab === 'profil' && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="card-title">Informations Personnelles</h2>
              {profileData?.student && (
                <button
                  type="button"
                  onClick={() => setShowEditProfileModal(true)}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}
                >
                  ✏️ Modifier mes coordonnées
                </button>
              )}
            </div>

            {profileSuccess && (
              <div style={{ padding: 12, backgroundColor: '#ecfdf5', color: '#166534', borderRadius: 8, marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
                ✓ Vos informations ont été mises à jour avec succès et sont désormais transmises à l'administration.
              </div>
            )}

            {profileData?.student ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
                <div><strong>Matricule :</strong> <span style={{ color: '#2563eb', fontWeight: 700 }}>{profileData.student.matricule}</span></div>
                <div><strong>Nom & Prénom :</strong> {profileData.student.nom} {profileData.student.prenom}</div>
                <div><strong>Année Académique :</strong> {profileData.student.annee_academique_nom}</div>
                <div><strong>Filière Inscrite :</strong> {profileData.inscription?.filiere_nom || 'N/A'}</div>
                <div><strong>Date & Lieu de Naissance :</strong> {profileData.student.date_naissance || 'N/A'} à {profileData.student.lieu_naissance || 'N/A'}</div>
                <div><strong>Sexe :</strong> {profileData.student.sexe === 'M' ? 'Masculin' : 'Féminin'}</div>
                <div><strong>Téléphone :</strong> {profileData.student.telephone || 'N/A'}</div>
                <div><strong>Email :</strong> {profileData.student.email || 'N/A'}</div>
                <div><strong>Tuteur Légal :</strong> {profileData.student.tuteur || 'N/A'}</div>
              </div>
            ) : <div>Chargement du profil...</div>}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Changer mon Mot de Passe</h2>
            </div>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
              Exigence de sécurité : le mot de passe doit contenir <strong>minimum 6 caractères et maximum 10 caractères</strong>.
            </p>

            {passSuccess && (
              <div style={{ padding: 12, backgroundColor: '#ecfdf5', color: '#166534', borderRadius: 8, marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
                Mot de passe mis à jour avec succès.
              </div>
            )}

            {passError && (
              <div style={{ padding: 12, backgroundColor: '#fef2f2', color: '#dc2626', borderRadius: 8, marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
                {passError}
              </div>
            )}

            <form onSubmit={handlePasswordChange}>
              <div className="form-group">
                <label className="form-label">Nouveau Mot de Passe (6 à 10 car.) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={10}
                  className="form-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
                <KeyRound size={16} /> Mettre à Jour
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. Supports de Cours */}
      {currentTab === 'supports' && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: 16 }}>
            <h2 className="card-title">Supports de Cours de Ma Filière</h2>
          </div>
          {renderSemesterFilter()}
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Matière</th>
                  <th>Semestre</th>
                  <th>Professeur</th>
                  <th style={{ textAlign: 'right' }}>Téléchargement</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const filteredSupports = supportsData.filter((m: any) => {
                    if (selectedSemestre === 'ALL') return true;
                    return m.semestre_code === selectedSemestre || (m.semestre_nom && m.semestre_nom.toLowerCase().includes(selectedSemestre.toLowerCase()));
                  });

                  if (filteredSupports.length === 0) {
                    return (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: 20 }}>
                          {selectedSemestre === 'ALL'
                            ? 'Aucun support disponible actuellement pour votre filière.'
                            : `Aucun support disponible pour le semestre ${selectedSemestre}.`}
                        </td>
                      </tr>
                    );
                  }

                  return filteredSupports.map((m: any) => (
                    <tr key={m.id}>
                      <td><strong style={{ color: '#2563eb' }}>{m.code}</strong></td>
                      <td style={{ fontWeight: 600 }}>{m.nom}</td>
                      <td><span className="badge badge-warning">{m.semestre_nom} ({m.semestre_code})</span></td>
                      <td>{m.professeur || 'Non renseigné'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {m.support_cours ? (
                          <a
                            href={`/uploads/${m.support_cours}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-primary btn-sm"
                          >
                            <Download size={14} />
                            <span>Télécharger Fichier</span>
                          </a>
                        ) : (
                          <span className="badge" style={{ backgroundColor: '#f1f5f9', color: '#64748b', border: '1px solid #cbd5e1' }}>
                            Support non encore joint
                          </span>
                        )}
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Bulletin de Notes (Style Classic Officiel à Colonnes, Sans Cubes) */}
      {currentTab === 'bulletin' && (
        <div className="bulletin-container classic-bulletin">
          {/* Header Officiel Académique */}
          <div className="bulletin-header" style={{ marginBottom: 20 }}>
            <div className="univ-info">
              <h1 style={{ color: '#1e3a8a', textTransform: 'uppercase', fontSize: 20, margin: 0 }}>
                UNIVERSITÉ UNIVERGESTION
              </h1>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: 3 }}>
                République du Mali • Ministère de l'Enseignement Supérieur
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                Direction des Examens et de la Scolarité
              </div>
            </div>
            <div className="bulletin-title" style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.3px', margin: 0 }}>
                RELEVÉ DE NOTES & RÉSULTATS
              </h2>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#2563eb', marginTop: 4 }}>
                Année Académique : {bulletinData?.inscription?.annee_academique || '2025-2026'}
              </div>
            </div>
          </div>

          {/* Student Info Box - Frame format */}
          {bulletinData?.student && (
            <div style={{
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              padding: '14px 18px',
              marginBottom: 20,
              backgroundColor: '#f8fafc',
              fontSize: 13,
              lineHeight: '1.8'
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '8px 24px' }}>
                <div><strong>Matricule :</strong> <span style={{ color: '#2563eb', fontWeight: 700 }}>{bulletinData.student.matricule}</span></div>
                <div><strong>Filière :</strong> <span style={{ fontWeight: 700 }}>{bulletinData.inscription?.filiere_nom}</span></div>
                <div><strong>Nom & Prénom :</strong> <span style={{ textTransform: 'uppercase', fontWeight: 700 }}>{bulletinData.student.nom}</span> {bulletinData.student.prenom}</div>
                <div><strong>Session :</strong> <span style={{ fontWeight: 600 }}>Normale</span></div>
                <div><strong>Né(e) le :</strong> {bulletinData.student.date_naissance || 'N/A'} à {bulletinData.student.lieu_naissance || 'N/A'}</div>
                <div><strong>Sexe :</strong> {bulletinData.student.sexe === 'M' ? 'Masculin' : 'Féminin'}</div>
              </div>
            </div>
          )}

          {/* Semester Filter Dropdown */}
          {renderSemesterFilter()}

          {/* Classic Multi-Column Table (No Cubes/Cards) */}
          <div className="table-responsive" style={{ marginBottom: 0 }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '13px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff'
            }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '2px solid #cbd5e1', color: '#0f172a' }}>
                  <th style={{ padding: '10px 12px', borderRight: '1px solid #cbd5e1', textAlign: 'left', width: '28%' }}>Matière / Intitulé UE</th>
                  <th style={{ padding: '10px 12px', borderRight: '1px solid #cbd5e1', textAlign: 'center', width: '13%' }}>NOTE CLASSE (40%)</th>
                  <th style={{ padding: '10px 12px', borderRight: '1px solid #cbd5e1', textAlign: 'center', width: '13%' }}>NOTE EXAMEN (60%)</th>
                  <th style={{ padding: '10px 12px', borderRight: '1px solid #cbd5e1', textAlign: 'center', width: '14%' }}>Moyenne Générale</th>
                  <th style={{ padding: '10px 12px', borderRight: '1px solid #cbd5e1', textAlign: 'center', width: '9%' }}>Crédit</th>
                  <th style={{ padding: '10px 12px', borderRight: '1px solid #cbd5e1', textAlign: 'center', width: '11%' }}>Mention</th>
                  <th style={{ padding: '10px 12px', textAlign: 'center', width: '12%' }}>Statut</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const allNotes = bulletinData?.notes || [];
                  const filteredNotes = allNotes.filter((n: any) => {
                    if (selectedSemestre === 'ALL') return true;
                    return n.semestre_code === selectedSemestre || (n.semestre_nom && n.semestre_nom.toLowerCase().includes(selectedSemestre.toLowerCase()));
                  });

                  if (filteredNotes.length === 0) {
                    return (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                          {selectedSemestre === 'ALL'
                            ? 'Aucune note saisie pour le moment.'
                            : `Aucune note disponible pour le semestre ${selectedSemestre}.`}
                        </td>
                      </tr>
                    );
                  }

                  return filteredNotes.map((n: any, idx: number) => {
                    const nc = n.note_classe !== undefined && n.note_classe !== null ? n.note_classe : n.note;
                    const ne = n.note_examen !== undefined && n.note_examen !== null ? n.note_examen : n.note;
                    const mg = n.moyenne_generale !== undefined ? n.moyenne_generale : n.note;
                    const credit = n.credit || 6;
                    const mention = n.mention || (mg >= 10 ? 'Passable' : 'Ajourné');
                    const isValide = mg >= 10;

                    return (
                      <tr key={n.id || idx} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                        <td style={{ padding: '10px 12px', borderRight: '1px solid #e2e8f0' }}>
                          <div style={{ fontWeight: 700, color: '#2563eb', fontSize: '11px' }}>{n.matiere_code} ({n.semestre_code})</div>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{n.matiere_nom}</div>
                        </td>
                        <td style={{ padding: '10px 12px', borderRight: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 600 }}>
                          {Number(nc).toFixed(2)} / 20
                        </td>
                        <td style={{ padding: '10px 12px', borderRight: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 600 }}>
                          {Number(ne).toFixed(2)} / 20
                        </td>
                        <td style={{
                          padding: '10px 12px',
                          borderRight: '1px solid #e2e8f0',
                          textAlign: 'center',
                          fontWeight: 800,
                          fontSize: '14px',
                          color: isValide ? '#15803d' : '#b91c1c'
                        }}>
                          {Number(mg).toFixed(2)} / 20
                        </td>
                        <td style={{ padding: '10px 12px', borderRight: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>
                          {credit} ECTS
                        </td>
                        <td style={{ padding: '10px 12px', borderRight: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 600, fontSize: '12px' }}>
                          {mention}
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                          {isValide ? (
                            <span className="badge badge-success">Validé</span>
                          ) : (
                            <span className="badge badge-danger">Ajourné</span>
                          )}
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>

              {/* Tabular Footer Summary Rows */}
              {bulletinData?.moyennes && (
                <tfoot style={{ borderTop: '2px solid #cbd5e1', backgroundColor: '#f8fafc' }}>
                  <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                    <td colSpan={3} style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'right', borderRight: '1px solid #cbd5e1', color: '#475569' }}>
                      MOYENNE SEMESTRE 1 (S1) :
                    </td>
                    <td style={{ padding: '10px 12px', fontWeight: 800, textAlign: 'center', borderRight: '1px solid #cbd5e1', fontSize: '13.5px', color: '#0f172a' }}>
                      {bulletinData.moyennes.moyS1} / 20
                    </td>
                    <td colSpan={3} style={{ padding: '10px 12px', textAlign: 'center', fontSize: '12px', fontWeight: 600 }}>
                      {bulletinData.moyennes.moyS1 !== 'N/A' && Number(bulletinData.moyennes.moyS1) >= 10 ? 'S1 Validé' : 'S1 Ajourné'}
                    </td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                    <td colSpan={3} style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'right', borderRight: '1px solid #cbd5e1', color: '#475569' }}>
                      MOYENNE SEMESTRE 2 (S2) :
                    </td>
                    <td style={{ padding: '10px 12px', fontWeight: 800, textAlign: 'center', borderRight: '1px solid #cbd5e1', fontSize: '13.5px', color: '#0f172a' }}>
                      {bulletinData.moyennes.moyS2} / 20
                    </td>
                    <td colSpan={3} style={{ padding: '10px 12px', textAlign: 'center', fontSize: '12px', fontWeight: 600 }}>
                      {bulletinData.moyennes.moyS2 !== 'N/A' && Number(bulletinData.moyennes.moyS2) >= 10 ? 'S2 Validé' : 'S2 Ajourné'}
                    </td>
                  </tr>

                  {bulletinData.moyennes.totalCreditsValides !== undefined && (
                    <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                      <td colSpan={3} style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'right', borderRight: '1px solid #cbd5e1', color: '#475569' }}>
                        TOTAL CRÉDITS CAPITALISÉS :
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 800, textAlign: 'center', borderRight: '1px solid #cbd5e1', fontSize: '13.5px', color: '#15803d' }}>
                        {bulletinData.moyennes.totalCreditsValides} / {bulletinData.moyennes.totalCreditsPossibles || 60} ECTS
                      </td>
                      <td colSpan={3} style={{ padding: '10px 12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: '#15803d' }}>
                        Crédits Capitalisés
                      </td>
                    </tr>
                  )}

                  <tr style={{ backgroundColor: '#eff6ff', fontWeight: 800 }}>
                    <td colSpan={3} style={{ padding: '12px 14px', textAlign: 'right', borderRight: '1px solid #cbd5e1', color: '#1e40af', fontSize: '13.5px' }}>
                      MOYENNE GÉNÉRALE ANNUELLE :
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center', borderRight: '1px solid #cbd5e1', fontSize: '16px', color: '#1d4ed8' }}>
                      {bulletinData.moyennes.moyAnnuelle} / 20
                    </td>
                    <td colSpan={3} style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <span className={`badge ${bulletinData.moyennes.decision === 'Admis' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '12px' }}>
                        {bulletinData.moyennes.decision === 'Admis' ? `ADMIS (${bulletinData.moyennes.mention})` : `AJOURNÉ`}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Signatures & Cachet Block */}
          <div style={{
            marginTop: 28,
            display: 'flex',
            justify: 'space-between',
            alignItems: 'flex-start',
            paddingTop: 16,
            borderTop: '1px dashed #cbd5e1',
            fontSize: 12,
            color: '#475569'
          }}>
            <div>
              <div>Fait à Bamako, le {new Date().toLocaleDateString('fr-FR')}</div>
              <div style={{ fontStyle: 'italic', marginTop: 4 }}>Document officiel délivré par le service des scolarités.</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 700, textTransform: 'uppercase', color: '#0f172a' }}>
                Le Directeur des Examens et de la Scolarité
              </div>
              <div style={{ height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontStyle: 'italic', fontSize: 11 }}>
                [ Signature & Cachet Officiel ]
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="hide-print" style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button onClick={() => window.print()} className="btn btn-primary" style={{ borderRadius: 20 }}>
              <Printer size={16} /> Imprimer le Bulletin
            </button>
          </div>
        </div>
      )}

      {/* 4. Paiements (SÉPARÉS PAR RÉINSCRIPTION/ANNEE) */}
      {currentTab === 'paiements' && (
        <div>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Suivi Financier & Historique de Paiements</h2>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              Chaque inscription et réinscription possède son propre suivi financier séparé.
            </p>
          </div>

          {paiementsData.length === 0 ? (
            <div className="card">Aucun paiement enregistré.</div>
          ) : (
            paiementsData.map((session, index) => (
              <div key={session.inscription_id} className="card" style={{ marginBottom: 24 }}>
                <div className="card-header">
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 700 }}>
                      Inscription Session {index + 1} : {session.filiere_nom} ({session.annee_academique})
                    </h3>
                  </div>
                  <span className={`badge ${session.reste === 0 ? 'badge-success' : 'badge-danger'}`}>
                    {session.reste === 0 ? 'Scolarité Solde' : `Reste : ${session.reste.toLocaleString()} FCFA`}
                  </span>
                </div>

                <div className="grid-3" style={{ marginBottom: 20 }}>
                  <div style={{ padding: 12, backgroundColor: '#f1f5f9', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, color: '#64748b' }}>PRIX TOTAL FILIÈRE</div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>{session.prix_filiere.toLocaleString()} FCFA</div>
                  </div>
                  <div style={{ padding: 12, backgroundColor: '#ecfdf5', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, color: '#166534' }}>TOTAL DEJA PAYÉ</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#10b981' }}>{session.total_paye.toLocaleString()} FCFA</div>
                  </div>
                  <div style={{ padding: 12, backgroundColor: '#fef2f2', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, color: '#991b1b' }}>RESTE À PAYER</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#dc2626' }}>{session.reste.toLocaleString()} FCFA</div>
                  </div>
                </div>

                <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Historique des Versements</h4>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>N° Reçu</th>
                        <th>Date du Versement</th>
                        <th>Montant Payé</th>
                      </tr>
                    </thead>
                    <tbody>
                      {session.historique.length === 0 ? (
                        <tr><td colSpan={3} style={{ textAlign: 'center', padding: 16 }}>Aucun versement effectué pour cette session.</td></tr>
                      ) : (
                        session.historique.map((p: any) => (
                          <tr key={p.id}>
                            <td><strong style={{ color: '#2563eb' }}>{p.recu_num || 'N/A'}</strong></td>
                            <td>{new Date(p.date_paiement).toLocaleString('fr-FR')}</td>
                            <td style={{ fontWeight: 700, color: '#10b981' }}>{p.montant.toLocaleString()} FCFA</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 5. Examen (Présentation Structurée sous Forme de Tableau en Colonnes) */}
      {currentTab === 'examen' && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: 16 }}>
            <div>
              <h2 className="card-title">Résultats des Examens & Décision du Jury</h2>
              <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                Bilan synthétique et résultats des épreuves d'évaluation académique.
              </p>
            </div>
          </div>

          {renderSemesterFilter()}

          {/* Table 1 : Bilan Récapitulatif des Examens */}
          <div className="table-responsive" style={{ marginBottom: 24 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40%' }}>Évaluation & Décision Académique</th>
                  <th style={{ width: '30%', textAlign: 'center' }}>Moyenne / Résultat</th>
                  <th style={{ width: '30%', textAlign: 'center' }}>Appréciation / Statut</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Moyenne Semestre 1 (S1)</strong></td>
                  <td style={{ textAlign: 'center', fontWeight: 800, fontSize: 14 }}>
                    {examenData?.moyS1 !== 'N/A' && examenData?.moyS1 !== undefined ? `${examenData.moyS1} / 20` : 'N/A'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {examenData?.moyS1 !== 'N/A' && examenData?.moyS1 !== undefined ? (
                      Number(examenData.moyS1) >= 10 ? <span className="badge badge-success">S1 Validé</span> : <span className="badge badge-danger">S1 Non Validé</span>
                    ) : <span className="badge badge-warning">En attente</span>}
                  </td>
                </tr>

                <tr>
                  <td><strong>Moyenne Semestre 2 (S2)</strong></td>
                  <td style={{ textAlign: 'center', fontWeight: 800, fontSize: 14 }}>
                    {examenData?.moyS2 !== 'N/A' && examenData?.moyS2 !== undefined ? `${examenData.moyS2} / 20` : 'N/A'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {examenData?.moyS2 !== 'N/A' && examenData?.moyS2 !== undefined ? (
                      Number(examenData.moyS2) >= 10 ? <span className="badge badge-success">S2 Validé</span> : <span className="badge badge-danger">S2 Non Validé</span>
                    ) : <span className="badge badge-warning">En attente</span>}
                  </td>
                </tr>

                <tr style={{ backgroundColor: '#eff6ff' }}>
                  <td><strong style={{ color: '#1d4ed8' }}>Moyenne Générale Annuelle</strong></td>
                  <td style={{ textAlign: 'center', fontWeight: 800, fontSize: 15, color: '#1d4ed8' }}>
                    {examenData?.moyAnnuelle !== 'N/A' && examenData?.moyAnnuelle !== undefined ? `${examenData.moyAnnuelle} / 20` : 'N/A'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="badge badge-blue" style={{ fontSize: 11 }}>
                      Calcul : (S1 + S2) / 2
                    </span>
                  </td>
                </tr>

                <tr>
                  <td><strong>Mention Acquisitive du Jury</strong></td>
                  <td style={{ textAlign: 'center', fontWeight: 700, color: '#0f172a' }}>
                    {examenData?.mention || 'En attente'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="badge badge-blue">{examenData?.mention !== 'En attente' ? 'Mention Attribuée' : 'Délibération'}</span>
                  </td>
                </tr>

                <tr style={{ backgroundColor: '#f8fafc' }}>
                  <td><strong style={{ textTransform: 'uppercase', color: '#0f172a' }}>Décision Finale du Jury</strong></td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`badge ${examenData?.decision === 'Admis' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 13, padding: '6px 14px' }}>
                      {examenData?.decision || 'En attente'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {examenData?.decision === 'Admis' ? (
                      <span className="badge badge-success">Passage Autorisé</span>
                    ) : examenData?.decision === 'Ajourné' ? (
                      <span className="badge badge-danger">Session de Rachat</span>
                    ) : (
                      <span className="badge badge-warning">En cours</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Table 2 : Détail des Notes d'Examen par Matière */}
          {bulletinData?.notes && bulletinData.notes.length > 0 && (
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: '#1e293b' }}>
                Détail des Épreuves par Unité d'Enseignement
              </h3>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: '15%' }}>Code UE</th>
                      <th style={{ width: '45%' }}>Matière / Épreuve</th>
                      <th style={{ width: '15%', textAlign: 'center' }}>Semestre</th>
                      <th style={{ width: '12%', textAlign: 'center' }}>Note / 20</th>
                      <th style={{ width: '13%', textAlign: 'center' }}>Résultat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const filteredExams = bulletinData.notes.filter((n: any) => {
                        if (selectedSemestre === 'ALL') return true;
                        return n.semestre_code === selectedSemestre || (n.semestre_nom && n.semestre_nom.toLowerCase().includes(selectedSemestre.toLowerCase()));
                      });

                      if (filteredExams.length === 0) {
                        return (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', padding: 16, color: '#64748b' }}>
                              Aucun examen enregistré pour le semestre {selectedSemestre}.
                            </td>
                          </tr>
                        );
                      }

                      return filteredExams.map((n: any) => (
                        <tr key={n.id}>
                          <td><strong style={{ color: '#2563eb' }}>{n.matiere_code}</strong></td>
                          <td style={{ fontWeight: 600 }}>{n.matiere_nom}</td>
                          <td style={{ textAlign: 'center' }}>{n.semestre_code}</td>
                          <td style={{ textAlign: 'center', fontWeight: 800, color: n.note >= 10 ? '#15803d' : '#b91c1c' }}>
                            {Number(n.note).toFixed(2)}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {n.note >= 10 ? (
                              <span className="badge badge-success">Validé</span>
                            ) : (
                              <span className="badge badge-danger">Ajourné</span>
                            )}
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Programme */}
      {currentTab === 'programme' && (
        <div>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>
              Programme de Formation : {programmeData?.filiere_nom} ({programmeData?.annee_academique})
            </h2>
          </div>

          {renderSemesterFilter()}

          {(() => {
            const allSemEntries = Object.entries(programmeData?.matieres_by_semestre || {});
            const filteredSemEntries = allSemEntries.filter(([semName]) => {
              if (selectedSemestre === 'ALL') return true;
              return semName.toLowerCase().includes(selectedSemestre.toLowerCase()) || semName.includes(selectedSemestre);
            });

            if (filteredSemEntries.length === 0) {
              return (
                <div className="card">
                  {selectedSemestre === 'ALL'
                    ? 'Aucune matière enregistrée dans le programme.'
                    : `Aucune matière enregistrée pour le semestre ${selectedSemestre}.`}
                </div>
              );
            }

            return filteredSemEntries.map(([semName, mats]: [string, any]) => (
              <div key={semName} className="card" style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: '#2563eb' }}>{semName}</h3>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Intitulé de la Matière</th>
                        <th>Professeur Enseignant</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mats.map((m: any) => (
                        <tr key={m.id}>
                          <td><strong>{m.code}</strong></td>
                          <td>{m.nom}</td>
                          <td>{m.professeur || 'Non attribué'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ));
          })()}
        </div>
      )}

      {/* Edit Personal Profile Modal */}
      {showEditProfileModal && (
        <div className="modal-overlay active">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Mettre à jour mes informations personnelles</h3>
              <button onClick={() => setShowEditProfileModal(false)} className="modal-close"><X size={20} /></button>
            </div>

            {profileError && (
              <div style={{ padding: 12, backgroundColor: '#fef2f2', color: '#dc2626', borderRadius: 8, marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
                {profileError}
              </div>
            )}

            <form onSubmit={handleUpdateProfile}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Date de Naissance</label>
                  <input
                    type="date"
                    className="form-input"
                    value={profileFormData.date_naissance}
                    onChange={(e) => setProfileFormData({ ...profileFormData, date_naissance: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Lieu de Naissance</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Ex: Bamako"
                    value={profileFormData.lieu_naissance}
                    onChange={(e) => setProfileFormData({ ...profileFormData, lieu_naissance: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Sexe</label>
                  <select
                    className="form-select"
                    value={profileFormData.sexe}
                    onChange={(e) => setProfileFormData({ ...profileFormData, sexe: e.target.value })}
                  >
                    <option value="M">Masculin (M)</option>
                    <option value="F">Féminin (F)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Téléphone</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="+223 00 00 00 00"
                    value={profileFormData.telephone}
                    onChange={(e) => setProfileFormData({ ...profileFormData, telephone: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Adresse Email</label>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="etudiant@exemple.com"
                    value={profileFormData.email}
                    onChange={(e) => setProfileFormData({ ...profileFormData, email: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Nom du Tuteur Légal / Parent</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Nom complet du tuteur"
                    value={profileFormData.tuteur}
                    onChange={(e) => setProfileFormData({ ...profileFormData, tuteur: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
                <button type="button" onClick={() => setShowEditProfileModal(false)} className="btn btn-secondary">
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Enregistrer & Transmettre à l'Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
