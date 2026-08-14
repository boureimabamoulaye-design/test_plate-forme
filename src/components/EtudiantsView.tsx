import React, { useEffect, useState } from 'react';
import { Search, Plus, Eye, Edit2, Trash2, Lock, Unlock, X } from 'lucide-react';
import { Etudiant, AnneeAcademique, Filiere } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';

export const EtudiantsView: React.FC = () => {
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [etudiants, setEtudiants] = useState<Etudiant[]>([]);
  const [annees, setAnnees] = useState<AnneeAcademique[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Etudiant | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    annee_academique_id: '',
    filiere_id: '',
    date_naissance: '',
    lieu_naissance: '',
    sexe: 'M',
    telephone: '',
    email: '',
    tuteur: '',
    mot_de_passe: 'etudiant123'
  });

  const fetchEtudiants = async (query = '') => {
    try {
      const res = await fetch(`/api/admin/etudiants?q=${encodeURIComponent(query)}`);
      const json = await res.json();
      setEtudiants(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [resA, resF] = await Promise.all([
        fetch('/api/admin/annees'),
        fetch('/api/admin/filieres')
      ]);
      const jsonA = await resA.json();
      const jsonF = await resF.json();
      setAnnees(jsonA);
      setFilieres(jsonF);

      if (jsonA.length > 0) setFormData(prev => ({ ...prev, annee_academique_id: String(jsonA[0].id) }));
      if (jsonF.length > 0) setFormData(prev => ({ ...prev, filiere_id: String(jsonF[0].id) }));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEtudiants('');
    fetchMetadata();
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    fetchEtudiants(val);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/etudiants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      if (json.success) {
        setShowAddModal(false);
        fetchEtudiants(searchQuery);
        setFormData({
          nom: '',
          prenom: '',
          annee_academique_id: annees[0]?.id ? String(annees[0].id) : '',
          filiere_id: filieres[0]?.id ? String(filieres[0].id) : '',
          date_naissance: '',
          lieu_naissance: '',
          sexe: 'M',
          telephone: '',
          email: '',
          tuteur: '',
          mot_de_passe: 'etudiant123'
        });
      } else {
        alert(json.error || 'Erreur lors de la création');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    try {
      const res = await fetch(`/api/admin/etudiants/${selectedStudent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      if (json.success) {
        setShowEditModal(false);
        fetchEtudiants(searchQuery);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteStudent = (student: Etudiant) => {
    confirmDelete({
      title: 'Placer l\'étudiant en corbeille',
      message: `Voulez-vous vraiment supprimer l'étudiant ${student.nom} ${student.prenom} (${student.matricule}) ? Il sera placé dans la corbeille de recyclage.`,
      confirmText: 'Mettre en corbeille',
      onConfirm: async () => {
        await fetch(`/api/admin/etudiants/${student.id}`, { method: 'DELETE' });
        fetchEtudiants(searchQuery);
      }
    });
  };

  const handleToggleBlock = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/etudiants/${id}/block`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        fetchEtudiants(searchQuery);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEditModal = (student: Etudiant) => {
    setSelectedStudent(student);
    setFormData({
      nom: student.nom,
      prenom: student.prenom,
      annee_academique_id: String(student.annee_academique_id),
      filiere_id: String((student as any).filiere_id || (filieres[0]?.id ? String(filieres[0].id) : '')),
      date_naissance: student.date_naissance || '',
      lieu_naissance: student.lieu_naissance || '',
      sexe: student.sexe || 'M',
      telephone: student.telephone || '',
      email: student.email || '',
      tuteur: student.tuteur || '',
      mot_de_passe: ''
    });
    setShowEditModal(true);
  };

  return (
    <div>
      {/* Header Bar with Search & Add Button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
        <div className="search-bar-wrapper">
          <Search className="search-icon" size={16} />
          <input
            type="text"
            className="search-input"
            placeholder="Rechercher par matricule, nom, prénom, email..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        <button onClick={() => setShowAddModal(true)} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
          <Plus size={16} /> Inscrire un étudiant
        </button>
      </div>

      {/* Student List Table */}
      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Matricule</th>
                <th>Nom & Prénom</th>
                <th>Filière</th>
                <th>Année Académique</th>
                <th>Sexe</th>
                <th>Téléphone / Email</th>
                <th>Tuteur</th>
                <th>Statut</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 20 }}>Chargement...</td></tr>
              ) : etudiants.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 20 }}>Aucun étudiant trouvé.</td></tr>
              ) : (
                etudiants.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <strong style={{ color: '#2563eb' }}>{e.matricule}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{e.nom} {e.prenom}</div>
                    </td>
                    <td>
                      <span className="badge badge-warning">{(e as any).filiere_nom || 'Non inscrit'}</span>
                    </td>
                    <td>{e.annee_academique_nom || 'N/A'}</td>
                    <td>
                      <span className={`badge ${e.sexe === 'M' ? 'badge-blue' : 'badge-warning'}`}>
                        {e.sexe}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>
                      <div>{e.telephone || 'N/A'}</div>
                      <div style={{ color: '#64748b' }}>{e.email || 'N/A'}</div>
                    </td>
                    <td>{e.tuteur || 'Non renseigné'}</td>
                    <td>
                      {e.est_bloque === 1 ? (
                        <span className="badge badge-danger">Bloqué</span>
                      ) : (
                        <span className="badge badge-success">Actif</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => { setSelectedStudent(e); setShowViewModal(true); }}
                          className="btn btn-secondary btn-sm"
                          title="Voir dossier complet"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => openEditModal(e)}
                          className="btn btn-secondary btn-sm"
                          title="Modifier"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleToggleBlock(e.id)}
                          className={`btn btn-sm ${e.est_bloque === 1 ? 'btn-warning' : 'btn-secondary'}`}
                          title={e.est_bloque === 1 ? 'Débloquer' : 'Bloquer'}
                        >
                          {e.est_bloque === 1 ? <Unlock size={14} /> : <Lock size={14} />}
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(e)}
                          className="btn btn-danger btn-sm"
                          title="Supprimer (Corbeille)"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="modal-overlay active">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Inscrire un Nouvel Étudiant</h3>
              <button onClick={() => setShowAddModal(false)} className="modal-close"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateStudent}>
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

                <div className="form-group">
                  <label className="form-label">Année Académique *</label>
                  <select
                    required
                    className="form-select"
                    value={formData.annee_academique_id}
                    onChange={(e) => setFormData({ ...formData, annee_academique_id: e.target.value })}
                  >
                    {annees.map(a => (
                      <option key={a.id} value={a.id}>{a.libelle}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Filière d'Origine *</label>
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
                  <label className="form-label">Date de Naissance</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.date_naissance}
                    onChange={(e) => setFormData({ ...formData, date_naissance: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Lieu de Naissance</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.lieu_naissance}
                    onChange={(e) => setFormData({ ...formData, lieu_naissance: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Sexe</label>
                  <select
                    className="form-select"
                    value={formData.sexe}
                    onChange={(e) => setFormData({ ...formData, sexe: e.target.value as 'M' | 'F' })}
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
                    value={formData.telephone}
                    onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Nom du Tuteur</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.tuteur}
                    onChange={(e) => setFormData({ ...formData, tuteur: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Mot de passe initial *</label>
                  <input
                    type="password"
                    required
                    className="form-input"
                    value={formData.mot_de_passe}
                    onChange={(e) => setFormData({ ...formData, mot_de_passe: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary">Annuler</button>
                <button type="submit" className="btn btn-primary">Enregistrer Étudiant</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {showEditModal && selectedStudent && (
        <div className="modal-overlay active">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Modifier Étudiant ({selectedStudent.matricule})</h3>
              <button onClick={() => setShowEditModal(false)} className="modal-close"><X size={20} /></button>
            </div>
            <form onSubmit={handleUpdateStudent}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Nom</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Prénom</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.prenom}
                    onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Date de Naissance</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.date_naissance}
                    onChange={(e) => setFormData({ ...formData, date_naissance: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Lieu de Naissance</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.lieu_naissance}
                    onChange={(e) => setFormData({ ...formData, lieu_naissance: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Sexe</label>
                  <select
                    className="form-select"
                    value={formData.sexe}
                    onChange={(e) => setFormData({ ...formData, sexe: e.target.value as 'M' | 'F' })}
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
                    value={formData.telephone}
                    onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tuteur</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.tuteur}
                    onChange={(e) => setFormData({ ...formData, tuteur: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Nouveau Mot de Passe (Laissez vide pour conserver)</label>
                  <input
                    type="password"
                    className="form-input"
                    value={formData.mot_de_passe}
                    onChange={(e) => setFormData({ ...formData, mot_de_passe: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">Annuler</button>
                <button type="submit" className="btn btn-primary">Mettre à Jour</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {showViewModal && selectedStudent && (
        <div className="modal-overlay active">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Fiche Étudiant : {selectedStudent.nom} {selectedStudent.prenom}</h3>
              <button onClick={() => setShowViewModal(false)} className="modal-close"><X size={20} /></button>
            </div>
            <div style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div><strong>Matricule :</strong> {selectedStudent.matricule}</div>
              <div><strong>Filière Inscrite :</strong> {(selectedStudent as any).filiere_nom || 'Non inscrite'}</div>
              <div><strong>Année Académique :</strong> {selectedStudent.annee_academique_nom}</div>
              <div><strong>Date & Lieu de Naissance :</strong> {selectedStudent.date_naissance || 'N/A'} à {selectedStudent.lieu_naissance || 'N/A'}</div>
              <div><strong>Sexe :</strong> {selectedStudent.sexe === 'M' ? 'Masculin' : 'Féminin'}</div>
              <div><strong>Téléphone :</strong> {selectedStudent.telephone || 'N/A'}</div>
              <div><strong>Email :</strong> {selectedStudent.email || 'N/A'}</div>
              <div><strong>Tuteur Légal :</strong> {selectedStudent.tuteur || 'N/A'}</div>
              <div><strong>Statut d'accès :</strong> {selectedStudent.est_bloque === 1 ? 'Bloqué' : 'Actif'}</div>
            </div>
            <div style={{ marginTop: 24, textAlign: 'right' }}>
              <button onClick={() => setShowViewModal(false)} className="btn btn-secondary">Fermer</button>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmationModal />
    </div>
  );
};
