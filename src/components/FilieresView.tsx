import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { Filiere } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';
import { useToast } from '../context/ToastContext';

export const FilieresView: React.FC = () => {
  const { toast } = useToast();
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Filiere | null>(null);
  const [formData, setFormData] = useState({ code: '', nom: '', prix: 0 });

  const fetchFilieres = async () => {
    try {
      const res = await fetch('/api/admin/filieres');
      const json = await res.json();
      setFilieres(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilieres();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingItem ? `/api/admin/filieres/${editingItem.id}` : '/api/admin/filieres';
      const method = editingItem ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      if (json.success) {
        setShowModal(false);
        toast.success(
          editingItem
            ? `La filière "${formData.nom}" a été modifiée avec succès.`
            : `La filière "${formData.nom}" (${formData.code}) a été créée avec succès !`,
          editingItem ? 'Filière Modifiée' : 'Filière Créée'
        );
        setEditingItem(null);
        setFormData({ code: '', nom: '', prix: 0 });
        fetchFilieres();
      } else {
        toast.error(json.error || 'Erreur lors de l\'enregistrement');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau lors de l\'enregistrement.');
    }
  };

  const handleDelete = (filiere: Filiere) => {
    confirmDelete({
      title: 'Placer la filière en corbeille',
      message: `Voulez-vous vraiment supprimer la filière "${filiere.nom}" (${filiere.code}) ? Elle sera transférée dans la corbeille.`,
      confirmText: 'Mettre en corbeille',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/filieres/${filiere.id}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          toast.success(`La filière "${filiere.nom}" a été déplacée vers la corbeille.`);
          fetchFilieres();
        } else {
          toast.error(json.error || 'Erreur lors de la suppression.');
        }
      }
    });
  };

  const openAdd = () => {
    setEditingItem(null);
    setFormData({ code: '', nom: '', prix: 0 });
    setShowModal(true);
  };

  const openEdit = (item: Filiere) => {
    setEditingItem(item);
    setFormData({ code: item.code, nom: item.nom, prix: item.prix });
    setShowModal(true);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Gestion des Filières Académiques</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>Configurez les codes, libellés et frais de scolarité associés.</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
          <Plus size={16} /> Ajouter une Filière
        </button>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Nom de la Filière</th>
                <th>Frais de Scolarité (Prix Total)</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20 }}>Chargement...</td></tr>
              ) : filieres.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20 }}>Aucune filière configurée.</td></tr>
              ) : (
                filieres.map((f) => (
                  <tr key={f.id}>
                    <td><strong style={{ color: '#2563eb' }}>{f.code}</strong></td>
                    <td style={{ fontWeight: 600 }}>{f.nom}</td>
                    <td><span className="badge badge-success">{f.prix.toLocaleString()} FCFA</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button onClick={() => openEdit(f)} className="btn btn-secondary btn-sm"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(f)} className="btn btn-danger btn-sm"><Trash2 size={14} /></button>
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
              <h3 className="modal-title">{editingItem ? 'Modifier Filière' : 'Ajouter une Filière'}</h3>
              <button onClick={() => setShowModal(false)} className="modal-close"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Code de la Filière (ex: INFO-GL) *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nom Complet de la Filière *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Frais de Scolarité Total (Prix FCFA) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  className="form-input"
                  value={formData.prix}
                  onChange={(e) => setFormData({ ...formData, prix: Number(e.target.value) })}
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
