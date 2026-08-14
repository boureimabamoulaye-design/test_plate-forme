import React, { useEffect, useState } from 'react';
import { Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { AdminUser } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';
import { useToast } from '../context/ToastContext';

export const AdministrateursView: React.FC = () => {
  const { toast } = useToast();
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ nom: '', prenom: '', email: '', password: '' });

  const fetchAdmins = async () => {
    try {
      const res = await fetch('/api/admin/administrateurs');
      const json = await res.json();
      setAdmins(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/administrateurs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      if (json.success) {
        setShowModal(false);
        toast.success(`Le compte administrateur pour ${formData.nom} ${formData.prenom} a été créé avec succès !`, 'Admin Créé');
        setFormData({ nom: '', prenom: '', email: '', password: '' });
        fetchAdmins();
      } else {
        toast.error(json.error || 'Erreur lors de la création');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau.');
    }
  };

  const handleDelete = (admin: AdminUser) => {
    confirmDelete({
      title: 'Supprimer un administrateur',
      message: `Voulez-vous vraiment supprimer le compte administrateur de ${admin.nom} ${admin.prenom} (${admin.email}) ?`,
      confirmText: 'Supprimer l\'admin',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/administrateurs/${admin.id}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          toast.success(`L'administrateur ${admin.nom} ${admin.prenom} a été retiré.`);
          fetchAdmins();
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
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Gestion des Administrateurs</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>Comptes ayant accès à l'espace de gestion d'établissement.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
          <Plus size={16} /> Nouvel Administrateur
        </button>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nom & Prénom</th>
                <th>Adresse Email</th>
                <th>Rôle</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20 }}>Chargement...</td></tr>
              ) : (
                admins.map((a) => (
                  <tr key={a.id}>
                    <td>#{a.id}</td>
                    <td style={{ fontWeight: 700 }}>{a.nom} {a.prenom}</td>
                    <td style={{ color: '#2563eb' }}>{a.email}</td>
                    <td><span className="badge badge-blue">{a.role || 'admin'}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleDelete(a)}
                        className="btn btn-danger btn-sm"
                        disabled={admins.length <= 1}
                        title="Supprimer cet administrateur"
                      >
                        <Trash2 size={14} />
                      </button>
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
              <h3 className="modal-title">Créer un Compte Administrateur</h3>
              <button onClick={() => setShowModal(false)} className="modal-close"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Nom *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Prénom *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.prenom}
                    onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Adresse Email *</label>
                  <input
                    type="email"
                    required
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Mot de Passe *</label>
                  <input
                    type="password"
                    required
                    className="form-input"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Annuler</button>
                <button type="submit" className="btn btn-primary">Créer le Compte</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteConfirmationModal />
    </div>
  );
};
