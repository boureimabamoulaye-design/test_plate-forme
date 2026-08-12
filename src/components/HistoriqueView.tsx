import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ActionHistorique } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';

export const HistoriqueView: React.FC = () => {
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [history, setHistory] = useState<ActionHistorique[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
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
      message: 'Voulez-vous vraiment réinitialiser et purger l\'intégralité du journal de traçabilité des actions ?',
      confirmText: 'Purger l\'historique',
      onConfirm: async () => {
        await fetch('/api/admin/historique', { method: 'DELETE' });
        fetchHistory();
      }
    });
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Journal d'Historique des Actions</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>
            Traçabilité complète des événements : connexions, ajouts, modifications, suppressions, paiements, notes, réinscriptions et blocages.
          </p>
        </div>
        {history.length > 0 && (
          <button onClick={handleClearHistory} className="btn btn-danger btn-sm">
            <Trash2 size={16} />
            <span>Effacer l'Historique</span>
          </button>
        )}
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date & Heure</th>
                <th>Utilisateur</th>
                <th>Type</th>
                <th>Action</th>
                <th>Détails de l'Opération</th>
                <th>Adresse IP</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20 }}>Chargement de l'historique...</td></tr>
              ) : history.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20 }}>Aucun événement enregistré.</td></tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12, color: '#64748b' }}>
                      {new Date(item.date_action).toLocaleString('fr-FR')}
                    </td>
                    <td style={{ fontWeight: 700 }}>{item.utilisateur_nom}</td>
                    <td>
                      <span className={`badge ${item.utilisateur_type === 'admin' ? 'badge-blue' : 'badge-warning'}`}>
                        {item.utilisateur_type}
                      </span>
                    </td>
                    <td><strong>{item.action}</strong></td>
                    <td style={{ fontSize: 12, color: '#334155' }}>{item.details}</td>
                    <td style={{ fontSize: 11, color: '#94a3b8' }}>{item.ip}</td>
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
