import React, { useEffect, useState } from 'react';
import { Users, CreditCard, BookOpen, GraduationCap, Lock, Unlock, ShieldAlert, ShieldCheck, History } from 'lucide-react';
import { ActionHistorique } from '../types';

export const DashboardView: React.FC = () => {
  const [data, setData] = useState<{
    totalEtudiants: number;
    totalPaiements: number;
    totalMatieres: number;
    totalFilieres: number;
    recentActions: ActionHistorique[];
    globalBlock: boolean;
  }>({
    totalEtudiants: 0,
    totalPaiements: 0,
    totalMatieres: 0,
    totalFilieres: 0,
    recentActions: [],
    globalBlock: false
  });

  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      const res = await fetch('/api/admin/dashboard');
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleToggleGlobalBlock = async () => {
    try {
      const res = await fetch('/api/admin/toggle-global-block', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setData(prev => ({ ...prev, globalBlock: json.globalBlock }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Chargement des données du tableau de bord...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. TOP BLOCKING / ACCESSIBILITY CONTROL BANNER */}
      <div style={{
        padding: '16px 20px',
        borderRadius: 12,
        backgroundColor: data.globalBlock ? '#fef2f2' : '#f0fdf4',
        border: `1px solid ${data.globalBlock ? '#fca5a5' : '#86efac'}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 42,
            height: 42,
            borderRadius: '50%',
            backgroundColor: data.globalBlock ? '#fee2e2' : '#dcfce7',
            color: data.globalBlock ? '#dc2626' : '#16a34a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            {data.globalBlock ? <ShieldAlert size={22} /> : <ShieldCheck size={22} />}
          </div>
          <div>
            <div style={{
              fontSize: 15,
              fontWeight: 800,
              color: data.globalBlock ? '#991b1b' : '#166534'
            }}>
              Contrôle d'Accès : {data.globalBlock ? 'Espace Étudiant BLOQUÉ' : 'Espace Étudiant ACCESSIBLE'}
            </div>
            <div style={{ fontSize: 12.5, color: '#475569', marginTop: 2 }}>
              {data.globalBlock
                ? "L'accès à l'espace étudiant est verrouillé sur l'ensemble de l'établissement."
                : "Les étudiants inscrits peuvent se connecter et consulter leurs informations."}
            </div>
          </div>
        </div>

        <button
          onClick={handleToggleGlobalBlock}
          className={`btn ${data.globalBlock ? 'btn-primary' : 'btn-danger'}`}
          style={{ padding: '10px 20px', borderRadius: 20, fontSize: 13 }}
        >
          {data.globalBlock ? (
            <>
              <Unlock size={16} />
              <span>Débloquer l'Espace Étudiant</span>
            </>
          ) : (
            <>
              <Lock size={16} />
              <span>Bloquer Tout l'Espace Étudiant</span>
            </>
          )}
        </button>
      </div>

      {/* 2. METRICS ROW */}
      <div className="grid-4">
        <div className="metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Total Étudiants</span>
            <Users size={20} color="#2563eb" />
          </div>
          <div className="metric-value">{data.totalEtudiants.toLocaleString()}</div>
          <span className="metric-sub">Inscrits au système</span>
        </div>

        <div className="metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Total Paiements</span>
            <CreditCard size={20} color="#10b981" />
          </div>
          <div className="metric-value">{data.totalPaiements.toLocaleString()} FCFA</div>
          <span className="metric-sub">Encaissements effectués</span>
        </div>

        <div className="metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Total Matières</span>
            <BookOpen size={20} color="#f59e0b" />
          </div>
          <div className="metric-value">{data.totalMatieres.toLocaleString()}</div>
          <span className="metric-sub">Unités d'enseignement</span>
        </div>

        <div className="metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Total Filières</span>
            <GraduationCap size={20} color="#6366f1" />
          </div>
          <div className="metric-value">{data.totalFilieres.toLocaleString()}</div>
          <span className="metric-sub">Programmes académiques</span>
        </div>
      </div>

      {/* 3. WIDE FULL-WIDTH HISTORIQUE (HISTORIQUE ÉLARGI) */}
      <div className="card" style={{ width: '100%' }}>
        <div className="card-header" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <History size={20} color="#2563eb" />
            <h2 className="card-title">Historique des Dernières Actions du Système</h2>
          </div>
          <span className="badge badge-blue">{data.recentActions.length} Actions Récentes</span>
        </div>

        <div className="table-responsive">
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '16%' }}>Date & Heure</th>
                <th style={{ width: '18%' }}>Utilisateur</th>
                <th style={{ width: '12%' }}>Type</th>
                <th style={{ width: '22%' }}>Intitulé Action</th>
                <th style={{ width: '32%' }}>Détails de l'Opération</th>
              </tr>
            </thead>
            <tbody>
              {data.recentActions.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                    Aucune action enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                data.recentActions.map((act) => (
                  <tr key={act.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                      {new Date(act.date_action).toLocaleString('fr-FR')}
                    </td>
                    <td style={{ fontWeight: 700, color: '#0f172a' }}>{act.utilisateur_nom}</td>
                    <td>
                      <span className={`badge ${act.utilisateur_type === 'admin' ? 'badge-blue' : 'badge-warning'}`}>
                        {act.utilisateur_type === 'admin' ? 'ADMINISTRATEUR' : 'ÉTUDIANT'}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: '#1e40af' }}>{act.action}</strong>
                    </td>
                    <td style={{ fontSize: 12.5, color: '#334155' }}>{act.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
