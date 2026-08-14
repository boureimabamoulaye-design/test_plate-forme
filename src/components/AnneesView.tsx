import React, { useEffect, useState } from 'react';
import { Plus, CheckCircle, Circle, Trash2, X } from 'lucide-react';
import { AnneeAcademique } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';
import { useToast } from '../context/ToastContext';

export const AnneesView: React.FC = () => {
  const { toast } = useToast();
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [annees, setAnnees] = useState<AnneeAcademique[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [libelle, setLibelle] = useState('');

  const fetchAnnees = async () => {
    try {
      const res = await fetch('/api/admin/annees');
      const json = await res.json();
      setAnnees(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnees();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/annees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ libelle })
      });
      const json = await res.json();
      if (json.success) {
        setShowModal(false);
        toast.success(`L'année académique "${libelle}" a été créée avec succès !`, 'Année Créée');
        setLibelle('');
        fetchAnnees();
      } else {
        toast.error(json.error || 'Erreur lors de la création');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau.');
    }
  };

  const handleActivate = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/annees/${id}/activate`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        toast.success("L'année académique a été définie comme active pour l'établissement !", 'Année Active');
        fetchAnnees();
      } else {
        toast.error(json.error || "Impossible d'activer cette année.");
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau.');
    }
  };

  const handleDelete = (annee: AnneeAcademique) => {
    confirmDelete({
      title: 'Placer l\'année académique en corbeille',
      message: `Voulez-vous vraiment supprimer l'année académique "${annee.libelle}" ? Elle sera déplacée dans la corbeille de recyclage.`,
      confirmText: 'Mettre en corbeille',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/annees/${annee.id}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          toast.success(`L'année académique "${annee.libelle}" a été déplacée vers la corbeille.`);
          fetchAnnees();
        } else {
          toast.error(json.error || 'Impossible de supprimer.');
        }
      }
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Gestion des Années Académiques</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>Activez l'année en cours pour cloisonner les inscriptions et les notes.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
          <Plus size={16} /> Nouvelle Année Académique
        </button>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Libellé Année</th>
                <th>Statut d'Activité</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20 }}>Chargement...</td></tr>
              ) : (
                annees.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong style={{ fontSize: 15, color: '#0f172a' }}>{a.libelle}</strong>
                    </td>
                    <td>
                      {a.est_active === 1 ? (
                        <span className="badge badge-success">
                          <CheckCircle size={12} style={{ marginRight: 4 }} />
                          Année Active en Cours
                        </span>
                      ) : (
                        <span className="badge badge-secondary" style={{ color: '#64748b' }}>Inactive</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        {a.est_active !== 1 && (
                          <>
                            <button
                              onClick={() => handleActivate(a.id)}
                              className="btn btn-secondary btn-sm"
                              title="Définir comme année active"
                            >
                              <Circle size={14} />
                              <span>Définir comme Active</span>
                            </button>
                            <button
                              onClick={() => handleDelete(a)}
                              className="btn btn-danger btn-sm"
                              title="Supprimer cette année (Corbeille)"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay active">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Créer une Année Académique</h3>
              <button onClick={() => setShowModal(false)} className="modal-close"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Libellé (ex: 2026-2027) *</label>
                <input
                  type="text"
                  required
                  placeholder="2026-2027"
                  className="form-input"
                  value={libelle}
                  onChange={(e) => setLibelle(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Annuler</button>
                <button type="submit" className="btn btn-primary">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteConfirmationModal />
    </div>
  );
};
