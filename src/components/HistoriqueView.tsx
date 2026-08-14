import React, { useEffect, useState, useMemo } from 'react';
import { Trash2, RefreshCw, Search, Download, Filter, Shield, User, Clock, Globe } from 'lucide-react';
import { ActionHistorique } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';

export const HistoriqueView: React.FC = () => {
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [history, setHistory] = useState<ActionHistorique[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/historique');
      const json = await res.json();
      setHistory(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = () => {
    confirmDelete({
      title: 'Effacer l\'historique des actions',
      message: 'Voulez-vous vraiment réinitialiser et purger l\'intégralité du journal de traçabilité des actions ? Cette action supprimera tous les logs d\'audit.',
      confirmText: 'Purger l\'historique',
      onConfirm: async () => {
        await fetch('/api/admin/historique', { method: 'DELETE' });
        fetchHistory();
      }
    });
  };

  const exportCSV = () => {
    if (history.length === 0) return;
    const headers = ['ID', 'Date & Heure', 'Utilisateur Type', 'Utilisateur ID', 'Nom Utilisateur', 'Action', 'Détails', 'IP'];
    const rows = filteredHistory.map(h => [
      h.id,
      `"${new Date(h.date_action).toLocaleString('fr-FR')}"`,
      `"${h.utilisateur_type}"`,
      h.utilisateur_id || '',
      `"${(h.utilisateur_nom || '').replace(/"/g, '""')}"`,
      `"${(h.action || '').replace(/"/g, '""')}"`,
      `"${(h.details || '').replace(/"/g, '""')}"`,
      `"${h.ip || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `journal_historique_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      // Type filter
      if (filterType !== 'all' && item.utilisateur_type !== filterType) {
        return false;
      }

      // Category filter
      if (filterCategory !== 'all') {
        const act = (item.action || '').toLowerCase();
        if (filterCategory === 'connexion' && !act.includes('connexion') && !act.includes('authentification') && !act.includes('session')) return false;
        if (filterCategory === 'notes' && !act.includes('note')) return false;
        if (filterCategory === 'paiement' && !act.includes('paiement') && !act.includes('versement') && !act.includes('encaissement')) return false;
        if (filterCategory === 'etudiant' && !act.includes('étudiant') && !act.includes('inscription') && !act.includes('réinscription') && !act.includes('blocage')) return false;
        if (filterCategory === 'academique' && !act.includes('filière') && !act.includes('semestre') && !act.includes('matière') && !act.includes('année')) return false;
      }

      // Search term
      if (search.trim()) {
        const query = search.toLowerCase();
        const nom = (item.utilisateur_nom || '').toLowerCase();
        const action = (item.action || '').toLowerCase();
        const details = (item.details || '').toLowerCase();
        const ip = (item.ip || '').toLowerCase();
        const type = (item.utilisateur_type || '').toLowerCase();
        return nom.includes(query) || action.includes(query) || details.includes(query) || ip.includes(query) || type.includes(query);
      }

      return true;
    });
  }, [history, search, filterType, filterCategory]);

  const getActionBadgeClass = (action: string) => {
    const act = (action || '').toLowerCase();
    if (act.includes('suppression') || act.includes('blocage') || act.includes('annulation') || act.includes('purge')) {
      return 'badge-danger';
    }
    if (act.includes('création') || act.includes('ajout') || act.includes('inscription') || act.includes('restauration')) {
      return 'badge-success';
    }
    if (act.includes('paiement') || act.includes('encaissement') || act.includes('versement')) {
      return 'badge-info';
    }
    if (act.includes('note') || act.includes('enregistrement')) {
      return 'badge-warning';
    }
    return 'badge-blue';
  };

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todayCount = history.filter(h => h.date_action && h.date_action.startsWith(today)).length;
    const adminCount = history.filter(h => h.utilisateur_type === 'admin').length;
    const studentCount = history.filter(h => h.utilisateur_type === 'etudiant').length;
    return { total: history.length, todayCount, adminCount, studentCount };
  }, [history]);

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0f172a' }}>Journal d'Historique et Traçabilité Complète</h2>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0 0' }}>
            Chaque modification, saisie, suppression, connexion et paramétrage effectué sur la plateforme est scrupuleusement journalisé.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={fetchHistory} className="btn btn-secondary btn-sm" title="Actualiser la liste">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Actualiser</span>
          </button>
          {history.length > 0 && (
            <>
              <button onClick={exportCSV} className="btn btn-secondary btn-sm" title="Télécharger le fichier CSV">
                <Download size={14} />
                <span>Exporter CSV</span>
              </button>
              <button onClick={handleClearHistory} className="btn btn-danger btn-sm" title="Purger tous les journaux">
                <Trash2 size={14} />
                <span>Purger</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Total Événements</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{stats.total}</div>
          </div>
        </div>

        <div className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: '#f0fdf4', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Aujourd'hui</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#16a34a' }}>{stats.todayCount}</div>
          </div>
        </div>

        <div className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: '#f8fafc', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={20} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Actions Admin</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{stats.adminCount}</div>
          </div>
        </div>

        <div className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fefce8', color: '#ca8a04', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={20} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Actions Étudiants</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#ca8a04' }}>{stats.studentCount}</div>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="card" style={{ padding: 14, marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 240px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Rechercher par utilisateur, action, détail ou IP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-control"
              style={{ paddingLeft: 34, height: 38 }}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="form-control"
              style={{ width: 'auto', height: 38, fontSize: 13 }}
            >
              <option value="all">Tous les types</option>
              <option value="admin">Administrateurs</option>
              <option value="etudiant">Étudiants</option>
              <option value="system">Système</option>
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="form-control"
              style={{ width: 'auto', height: 38, fontSize: 13 }}
            >
              <option value="all">Toutes les catégories</option>
              <option value="connexion">Connexions / Déconnexions</option>
              <option value="etudiant">Dossiers & Inscriptions</option>
              <option value="notes">Notes & Examens</option>
              <option value="paiement">Paiements Scolarité</option>
              <option value="academique">Structure Académique</option>
            </select>
          </div>
        </div>
      </div>

      {/* History Data Table */}
      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Date & Heure</th>
                <th style={{ width: 160 }}>Utilisateur</th>
                <th style={{ width: 100 }}>Profil</th>
                <th style={{ width: 190 }}>Action Réalisée</th>
                <th>Détails de l'Opération</th>
                <th style={{ width: 120 }}>Adresse IP</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
                      <RefreshCw size={18} className="spin" />
                      <span>Chargement du journal d'audit en direct...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                    {search || filterType !== 'all' || filterCategory !== 'all' ? (
                      <div>Aucun événement ne correspond à vos critères de recherche.</div>
                    ) : (
                      <div>Aucun événement n'est encore enregistré dans le journal.</div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item) => (
                  <tr key={item.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12, color: '#64748b' }}>
                      {new Date(item.date_action).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </td>
                    <td style={{ fontWeight: 600, color: '#0f172a' }}>
                      {item.utilisateur_nom || 'Système / Anonyme'}
                    </td>
                    <td>
                      <span className={`badge ${item.utilisateur_type === 'admin' ? 'badge-blue' : item.utilisateur_type === 'etudiant' ? 'badge-warning' : 'badge-secondary'}`}>
                        {item.utilisateur_type === 'admin' ? 'Admin' : item.utilisateur_type === 'etudiant' ? 'Étudiant' : 'Système'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getActionBadgeClass(item.action)}`} style={{ fontWeight: 600 }}>
                        {item.action}
                      </span>
                    </td>
                    <td style={{ fontSize: 13, color: '#334155', lineHeight: 1.4 }}>
                      {item.details}
                    </td>
                    <td style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Globe size={12} style={{ color: '#94a3b8' }} />
                        <span>{item.ip || '127.0.0.1'}</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <DeleteConfirmationModal />
    </div>
  );
};
