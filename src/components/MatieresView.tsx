import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, FileText, Upload, X } from 'lucide-react';
import { Matiere, Filiere, Semestre } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';
import { useToast } from '../context/ToastContext';

export const MatieresView: React.FC = () => {
  const { toast } = useToast();
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Matiere | null>(null);

  const [formData, setFormData] = useState({
    code: '',
    nom: '',
    filiere_id: '',
    semestre_id: '',
    professeur: '',
    type_ue: 'Majeure'
  });
  const [fileSupport, setFileSupport] = useState<File | null>(null);

  const fetchMatieres = async () => {
    try {
      const res = await fetch('/api/admin/matieres');
      const json = await res.json();
      setMatieres(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [resF, resS] = await Promise.all([
        fetch('/api/admin/filieres'),
        fetch('/api/admin/semestres')
      ]);
      const jsonF = await resF.json();
      const jsonS = await resS.json();
      setFilieres(jsonF);
      setSemestres(jsonS);

      if (jsonF.length > 0) setFormData(prev => ({ ...prev, filiere_id: String(jsonF[0].id) }));
      if (jsonS.length > 0) setFormData(prev => ({ ...prev, semestre_id: String(jsonS[0].id) }));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMatieres();
    fetchMetadata();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const form = new FormData();
      form.append('code', formData.code);
      form.append('nom', formData.nom);
      form.append('filiere_id', formData.filiere_id);
      form.append('semestre_id', formData.semestre_id);
      form.append('professeur', formData.professeur);
      form.append('type_ue', formData.type_ue);
      if (fileSupport) {
        form.append('support', fileSupport);
      }

      const url = editingItem ? `/api/admin/matieres/${editingItem.id}` : '/api/admin/matieres';
      const method = editingItem ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        body: form
      });
      const json = await res.json();
      if (json.success) {
        setShowModal(false);
        toast.success(
          editingItem
            ? `La matière "${formData.nom}" a été modifiée avec succès.`
            : `La matière "${formData.nom}" (${formData.code}) a été créée avec succès !`,
          editingItem ? 'Matière Modifiée' : 'Matière Créée'
        );
        setEditingItem(null);
        setFileSupport(null);
        fetchMatieres();
      } else {
        toast.error(json.error || 'Erreur lors de l\'enregistrement');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau lors de l\'enregistrement.');
    }
  };

  const handleDelete = (matiere: Matiere) => {
    confirmDelete({
      title: 'Placer la matière en corbeille',
      message: `Voulez-vous vraiment supprimer la matière "${matiere.nom}" (${matiere.code}) ? Elle sera transférée dans la corbeille.`,
      confirmText: 'Mettre en corbeille',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/matieres/${matiere.id}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          toast.success(`La matière "${matiere.nom}" a été déplacée vers la corbeille.`);
          fetchMatieres();
        } else {
          toast.error(json.error || 'Erreur lors de la suppression.');
        }
      }
    });
  };

  const openAdd = () => {
    setEditingItem(null);
    setFormData({
      code: '',
      nom: '',
      filiere_id: filieres[0]?.id ? String(filieres[0].id) : '',
      semestre_id: semestres[0]?.id ? String(semestres[0].id) : '',
      professeur: '',
      type_ue: 'Majeure'
    });
    setFileSupport(null);
    setShowModal(true);
  };

  const openEdit = (m: Matiere) => {
    setEditingItem(m);
    setFormData({
      code: m.code,
      nom: m.nom,
      filiere_id: String(m.filiere_id),
      semestre_id: String(m.semestre_id),
      professeur: m.professeur || '',
      type_ue: m.type_ue || 'Majeure'
    });
    setFileSupport(null);
    setShowModal(true);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Gestion des Matières et Supports</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>Associez les cours aux filières et téléversez les fichiers pédagogiques.</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
          <Plus size={16} /> Nouvelle Matière
        </button>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Nom de la Matière</th>
                <th>Type UE (LMD)</th>
                <th>Filière</th>
                <th>Semestre</th>
                <th>Professeur</th>
                <th>Support de Cours</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 20 }}>Chargement...</td></tr>
              ) : matieres.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 20 }}>Aucune matière enregistrée.</td></tr>
              ) : (
                matieres.map((m) => (
                  <tr key={m.id}>
                    <td><strong style={{ color: '#2563eb' }}>{m.code}</strong></td>
                    <td style={{ fontWeight: 600 }}>{m.nom}</td>
                    <td>
                      {m.type_ue === 'Mineure' ? (
                        <span className="badge badge-warning" style={{ fontWeight: 700 }}>UE Mineure</span>
                      ) : (
                        <span className="badge badge-blue" style={{ fontWeight: 700 }}>UE Majeure</span>
                      )}
                    </td>
                    <td><span className="badge badge-blue">{m.filiere_code || m.filiere_nom}</span></td>
                    <td><span className="badge badge-warning">{m.semestre_nom || m.semestre_code}</span></td>
                    <td>{m.professeur || 'Non attribué'}</td>
                    <td>
                      {m.support_cours ? (
                        <a
                          href={`/uploads/${m.support_cours}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                          style={{ textDecoration: 'none' }}
                        >
                          <FileText size={14} color="#2563eb" />
                          <span>PDF / Fichier</span>
                        </a>
                      ) : (
                        <span style={{ fontSize: 12, color: '#94a3b8' }}>Aucun support</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button onClick={() => openEdit(m)} className="btn btn-secondary btn-sm"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(m)} className="btn btn-danger btn-sm"><Trash2 size={14} /></button>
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
              <h3 className="modal-title">{editingItem ? 'Modifier Matière' : 'Ajouter une Matière'}</h3>
              <button onClick={() => setShowModal(false)} className="modal-close"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Code Matière (ex: ALG-101) *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Nom de la Matière *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Type d'Unité d'Enseignement (LMD) *</label>
                  <select
                    required
                    className="form-select"
                    value={formData.type_ue}
                    onChange={(e) => setFormData({ ...formData, type_ue: e.target.value })}
                  >
                    <option value="Majeure">Majeure (UE Fondamentale / Obligatoire)</option>
                    <option value="Mineure">Mineure (UE Complémentaire / Optionnelle)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Professeur Responsable</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ex: Dr. Kouassi Marc"
                    value={formData.professeur}
                    onChange={(e) => setFormData({ ...formData, professeur: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Filière Associée *</label>
                  <select
                    required
                    className="form-select"
                    value={formData.filiere_id}
                    onChange={(e) => setFormData({ ...formData, filiere_id: e.target.value })}
                  >
                    {filieres.map(f => (
                      <option key={f.id} value={f.id}>{f.code} - {f.nom}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Semestre *</label>
                  <select
                    required
                    className="form-select"
                    value={formData.semestre_id}
                    onChange={(e) => setFormData({ ...formData, semestre_id: e.target.value })}
                  >
                    {semestres.map(s => (
                      <option key={s.id} value={s.id}>{s.nom}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Support de Cours (PDF, Document)</label>
                  <input
                    type="file"
                    className="form-input"
                    onChange={(e) => setFileSupport(e.target.files ? e.target.files[0] : null)}
                  />
                  {editingItem?.support_cours && !fileSupport && (
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                      Fichier actuel : {editingItem.support_cours}
                    </div>
                  )}
                </div>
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
