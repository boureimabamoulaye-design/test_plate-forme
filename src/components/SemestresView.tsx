import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { Semestre } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';
import { useToast } from '../context/ToastContext';

export const SemestresView: React.FC = () => {
  const { toast } = useToast();
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Semestre | null>(null);
  const [formData, setFormData] = useState({ code: '', nom: '' });

  const fetchSemestres = async () => {
    try {
      const res = await fetch('/api/admin/semestres');
      const json = await res.json();
      setSemestres(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSemestres();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingItem ? `/api/admin/semestres/${editingItem.id}` : '/api/admin/semestres';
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
            ? `Le semestre "${formData.nom}" a été mis à jour.`
            : `Le semestre "${formData.nom}" (${formData.code}) a été créé avec succès !`,
          editingItem ? 'Semestre Modifié' : 'Semestre Créé'
        );
        setEditingItem(null);
        setFormData({ code: '', nom: '' });
        fetchSemestres();
      } else {
        toast.error(json.error || 'Erreur lors de l\'enregistrement');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau.');
    }
  };

  const handleDelete = (semestre: Semestre) => {
    confirmDelete({
      title: 'Placer le semestre en corbeille',
      message: `Voulez-vous vraiment supprimer le semestre "${semestre.nom}" (${semestre.code}) ? Il sera déplacé dans la corbeille.`,
      confirmText: 'Mettre en corbeille',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/semestres/${semestre.id}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          toast.success(`Le semestre "${semestre.nom}" a été placé dans la corbeille.`);
          fetchSemestres();
        } else {
          toast.error(json.error || 'Erreur lors de la suppression.');
        }
      }
    });
  };

  const openAdd = () => {
    setEditingItem(null);
    setFormData({ code: '', nom: '' });
    setShowModal(true);
  };

  const openEdit = (item: Semestre) => {
    setEditingItem(item);
    setFormData({ code: item.code, nom: item.nom });
    setShowModal(true);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Gestion des Semestres</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>Organisez les périodes d'évaluation académique (S1, S2...).</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
          <Plus size={16} /> Ajouter un Semestre
        </button>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Nom du Semestre</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20 }}>Chargement...</td></tr>
              ) : semestres.length === 0 ? (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20 }}>Aucun semestre configuré.</td></tr>
              ) : (
                semestres.map((s) => (
                  <tr key={s.id}>
                    <td><strong style={{ color: '#2563eb' }}>{s.code}</strong></td>
                    <td style={{ fontWeight: 600 }}>{s.nom}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button onClick={() => openEdit(s)} className="btn btn-secondary btn-sm"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(s)} className="btn btn-danger btn-sm"><Trash2 size={14} /></button>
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
              <h3 className="modal-title">{editingItem ? 'Modifier Semestre' : 'Ajouter un Semestre'}</h3>
              <button onClick={() => setShowModal(false)} className="modal-close"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Code du Semestre (ex: S1) *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nom du Semestre *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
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
