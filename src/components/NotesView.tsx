import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertCircle, Trash2, Edit3, Search, Filter, X, Award, Check } from 'lucide-react';
import { AnneeAcademique, Filiere, Semestre, Matiere } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';
import { useToast } from '../context/ToastContext';

interface StudentGradeRow {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  notes: Record<number, { note_classe?: number; note_examen?: number; note?: number }>;
}

export const NotesView: React.FC = () => {
  const { toast } = useToast();
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [annees, setAnnees] = useState<AnneeAcademique[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [semestres, setSemestres] = useState<Semestre[]>([]);

  const [selectedAnnee, setSelectedAnnee] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedSemestre, setSelectedSemestre] = useState('');

  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [sansNotes, setSansNotes] = useState<StudentGradeRow[]>([]);
  const [avecNotes, setAvecNotes] = useState<StudentGradeRow[]>([]);

  // Filtering states
  const [activeFilter, setActiveFilter] = useState<'all' | 'avec_notes' | 'sans_notes'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Editing state for matrix grades:
  // nc_${studentId}_${matiereId} -> Note de Classe (40%)
  // ne_${studentId}_${matiereId} -> Note d'Examen (60%)
  const [gradesState, setGradesState] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Single student edit modal state
  const [editingStudent, setEditingStudent] = useState<StudentGradeRow | null>(null);
  const [studentModalGrades, setStudentModalGrades] = useState<Record<number, { nc: number; ne: number }>>({});
  const [modalSaving, setModalSaving] = useState(false);

  const fetchFilters = async () => {
    try {
      const [resA, resF, resS] = await Promise.all([
        fetch('/api/admin/annees'),
        fetch('/api/admin/filieres'),
        fetch('/api/admin/semestres')
      ]);
      const jsonA = await resA.json();
      const jsonF = await resF.json();
      const jsonS = await resS.json();

      setAnnees(jsonA);
      setFilieres(jsonF);
      setSemestres(jsonS);

      if (jsonA.length > 0) setSelectedAnnee(String(jsonA[0].id));
      if (jsonF.length > 0) setSelectedFiliere(String(jsonF[0].id));
      if (jsonS.length > 0) setSelectedSemestre(String(jsonS[0].id));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchGrid = async () => {
    if (!selectedAnnee || !selectedFiliere || !selectedSemestre) return;

    try {
      const res = await fetch(`/api/admin/notes/grid?annee_id=${selectedAnnee}&filiere_id=${selectedFiliere}&semestre_id=${selectedSemestre}`);
      const json = await res.json();

      setMatieres(json.matieres);
      setSansNotes(json.sans_notes);
      setAvecNotes(json.avec_notes);

      const initialState: Record<string, number> = {};
      const allStudents = [...json.sans_notes, ...json.avec_notes];

      allStudents.forEach((st: StudentGradeRow) => {
        json.matieres.forEach((m: Matiere) => {
          const item = st.notes && st.notes[m.id];
          if (item) {
            initialState[`nc_${st.id}_${m.id}`] = item.note_classe !== undefined ? item.note_classe : (item.note || 0);
            initialState[`ne_${st.id}_${m.id}`] = item.note_examen !== undefined ? item.note_examen : (item.note || 0);
          } else {
            initialState[`nc_${st.id}_${m.id}`] = 0;
            initialState[`ne_${st.id}_${m.id}`] = 0;
          }
        });
      });

      setGradesState(initialState);
      setSaveSuccess(false);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchGrid();
  }, [selectedAnnee, selectedFiliere, selectedSemestre]);

  const handleGradeChange = (studentId: number, matiereId: number, type: 'nc' | 'ne', val: string) => {
    const num = Math.min(20, Math.max(0, parseFloat(val) || 0));
    setGradesState(prev => ({
      ...prev,
      [`${type}_${studentId}_${matiereId}`]: num
    }));
  };

  const handleOpenStudentEditModal = (st: StudentGradeRow) => {
    setEditingStudent(st);
    const initialModal: Record<number, { nc: number; ne: number }> = {};
    matieres.forEach(m => {
      const nc = gradesState[`nc_${st.id}_${m.id}`] !== undefined ? gradesState[`nc_${st.id}_${m.id}`] : (st.notes?.[m.id]?.note_classe || 0);
      const ne = gradesState[`ne_${st.id}_${m.id}`] !== undefined ? gradesState[`ne_${st.id}_${m.id}`] : (st.notes?.[m.id]?.note_examen || 0);
      initialModal[m.id] = { nc, ne };
    });
    setStudentModalGrades(initialModal);
  };

  const handleSaveStudentModal = async () => {
    if (!editingStudent) return;
    setModalSaving(true);

    const gradesMatrix: any[] = [];
    matieres.forEach(m => {
      const g = studentModalGrades[m.id] || { nc: 0, ne: 0 };
      const noteFinal = Number(((g.nc * 0.4) + (g.ne * 0.6)).toFixed(2));
      gradesMatrix.push({
        etudiant_id: editingStudent.id,
        matiere_id: m.id,
        note_classe: g.nc,
        note_examen: g.ne,
        note: noteFinal
      });
    });

    try {
      const res = await fetch('/api/admin/notes/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          annee_id: Number(selectedAnnee),
          filiere_id: Number(selectedFiliere),
          semestre_id: Number(selectedSemestre),
          gradesMatrix
        })
      });

      const json = await res.json();
      if (json.success) {
        setEditingStudent(null);
        setSaveSuccess(true);
        toast.success(`Notes de ${editingStudent.nom} ${editingStudent.prenom} enregistrées avec succès !`, 'Notes Enregistrées');
        fetchGrid();
      } else {
        toast.error(json.error || 'Erreur lors de l\'enregistrement des notes.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau lors de l\'enregistrement.');
    } finally {
      setModalSaving(false);
    }
  };

  const handleDeleteStudentNotes = (st: StudentGradeRow) => {
    confirmDelete({
      title: 'Supprimer les notes de cet étudiant',
      message: `Voulez-vous vraiment effacer les notes enregistrées pour l'étudiant ${st.nom} ${st.prenom} (${st.matricule}) ?`,
      confirmText: 'Effacer ses notes',
      onConfirm: async () => {
        const res = await fetch('/api/admin/notes/student', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            etudiant_id: st.id,
            annee_id: Number(selectedAnnee),
            filiere_id: Number(selectedFiliere),
            semestre_id: Number(selectedSemestre)
          })
        });
        const json = await res.json();
        if (json.success) {
          toast.success(`Notes de l'étudiant ${st.nom} ${st.prenom} supprimées avec succès.`);
          fetchGrid();
        } else {
          toast.error(json.error || 'Erreur lors de la suppression des notes.');
        }
      }
    });
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setSaveSuccess(false);

    const gradesMatrix: any[] = [];
    const allStudents = [...sansNotes, ...avecNotes];

    allStudents.forEach((st) => {
      matieres.forEach((m) => {
        const nc = gradesState[`nc_${st.id}_${m.id}`] ?? 0;
        const ne = gradesState[`ne_${st.id}_${m.id}`] ?? 0;
        const noteFinal = Number(((nc * 0.4) + (ne * 0.6)).toFixed(2));

        gradesMatrix.push({
          etudiant_id: st.id,
          matiere_id: m.id,
          note_classe: nc,
          note_examen: ne,
          note: noteFinal
        });
      });
    });

    try {
      const res = await fetch('/api/admin/notes/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          annee_id: Number(selectedAnnee),
          filiere_id: Number(selectedFiliere),
          semestre_id: Number(selectedSemestre),
          gradesMatrix
        })
      });

      const json = await res.json();
      if (json.success) {
        setSaveSuccess(true);
        toast.success('L\'ensemble des notes du semestre a été sauvegardé avec succès !', 'Sauvegarde Réussie');
        fetchGrid();
      } else {
        toast.error(json.error || 'Erreur lors de la sauvegarde des notes.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetNotes = () => {
    confirmDelete({
      title: 'Effacer les notes du semestre',
      message: 'Voulez-vous vraiment effacer TOUTES les notes enregistrées pour cette filière, ce semestre et cette année académique ? Cette action réinitialisera la grille de notes.',
      confirmText: 'Effacer toutes les notes',
      onConfirm: async () => {
        const res = await fetch('/api/admin/notes/reset', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            annee_id: Number(selectedAnnee),
            filiere_id: Number(selectedFiliere),
            semestre_id: Number(selectedSemestre)
          })
        });
        const json = await res.json();
        if (json.success) {
          toast.success('Toutes les notes de cette grille ont été effacées.');
          fetchGrid();
        } else {
          toast.error(json.error || 'Erreur lors de la réinitialisation.');
        }
      }
    });
  };

  // Helper to filter student lists by search query
  const filterList = (list: StudentGradeRow[]) => {
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter(st =>
      st.nom.toLowerCase().includes(q) ||
      st.prenom.toLowerCase().includes(q) ||
      st.matricule.toLowerCase().includes(q)
    );
  };

  const filteredSansNotes = filterList(sansNotes);
  const filteredAvecNotes = filterList(avecNotes);

  const calculateStudentOverallAvg = (st: StudentGradeRow) => {
    if (matieres.length === 0) return 0;
    let sum = 0;
    matieres.forEach(m => {
      const nc = gradesState[`nc_${st.id}_${m.id}`] !== undefined ? gradesState[`nc_${st.id}_${m.id}`] : 0;
      const ne = gradesState[`ne_${st.id}_${m.id}`] !== undefined ? gradesState[`ne_${st.id}_${m.id}`] : 0;
      sum += (nc * 0.4) + (ne * 0.6);
    });
    return sum / matieres.length;
  };

  const renderStudentTable = (students: StudentGradeRow[], title: string, titleColor: string, isWithNotes: boolean) => (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: titleColor, display: 'flex', alignItems: 'center', gap: 8 }}>
          {isWithNotes ? <Check size={18} style={{ color: '#16a34a' }} /> : <AlertCircle size={18} style={{ color: '#dc2626' }} />}
          <span>{title} ({students.length})</span>
        </div>
      </div>

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '180px', padding: '10px' }}>Étudiant</th>
              {matieres.map(m => (
                <th key={m.id} style={{ textAlign: 'center', minWidth: '120px', padding: '8px 4px' }}>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>{m.code}</div>
                  <div style={{ fontSize: 9, color: '#475569', fontWeight: 600 }}>NC 40% | NE 60%</div>
                </th>
              ))}
              <th style={{ textAlign: 'center', width: '100px', padding: '8px 10px' }}>Moyenne</th>
              <th style={{ textAlign: 'center', width: '120px', padding: '8px 10px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={matieres.length + 3} style={{ textAlign: 'center', padding: 20, color: '#64748b' }}>
                  Aucun étudiant dans cette catégorie.
                </td>
              </tr>
            ) : (
              students.map(st => {
                const overallAvg = calculateStudentOverallAvg(st);
                return (
                  <tr key={st.id}>
                    <td style={{ padding: '10px' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.2 }}>{st.nom} {st.prenom}</div>
                      <div style={{ fontSize: 11, color: '#2563eb', fontWeight: 600 }}>{st.matricule}</div>
                    </td>
                    {matieres.map(m => {
                      const nc = gradesState[`nc_${st.id}_${m.id}`] !== undefined ? gradesState[`nc_${st.id}_${m.id}`] : 0;
                      const ne = gradesState[`ne_${st.id}_${m.id}`] !== undefined ? gradesState[`ne_${st.id}_${m.id}`] : 0;
                      const moy = Number(((nc * 0.4) + (ne * 0.6)).toFixed(2));

                      return (
                        <td key={m.id} style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px' }}>
                          <div style={{ display: 'flex', gap: 3, justifyContent: 'center', alignItems: 'center', marginBottom: 3 }}>
                            <div style={{ textAlign: 'center' }}>
                              <span style={{ fontSize: 8.5, color: '#64748b', fontWeight: 700, display: 'block' }}>NC</span>
                              <input
                                type="number"
                                min="0"
                                max="20"
                                step="0.25"
                                style={{ width: 46, height: 28, textAlign: 'center', padding: '2px', fontSize: 12, borderRadius: 6 }}
                                className="form-input"
                                value={nc}
                                onChange={(e) => handleGradeChange(st.id, m.id, 'nc', e.target.value)}
                              />
                            </div>
                            <div style={{ textAlign: 'center' }}>
                              <span style={{ fontSize: 8.5, color: '#64748b', fontWeight: 700, display: 'block' }}>NE</span>
                              <input
                                type="number"
                                min="0"
                                max="20"
                                step="0.25"
                                style={{ width: 46, height: 28, textAlign: 'center', padding: '2px', fontSize: 12, fontWeight: 700, borderRadius: 6 }}
                                className="form-input"
                                value={ne}
                                onChange={(e) => handleGradeChange(st.id, m.id, 'ne', e.target.value)}
                              />
                            </div>
                          </div>
                          <div style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            padding: '1px 3px',
                            borderRadius: 4,
                            backgroundColor: moy >= 10 ? '#f0fdf4' : '#fef2f2',
                            color: moy >= 10 ? '#15803d' : '#b91c1c',
                            border: `1px solid ${moy >= 10 ? '#bbf7d0' : '#fecaca'}`,
                            display: 'inline-block'
                          }}>
                            Moy: {moy.toFixed(2)}
                          </div>
                        </td>
                      );
                    })}
                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '10px' }}>
                      <span className={`badge ${overallAvg >= 10 ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 12, fontWeight: 800 }}>
                        {overallAvg.toFixed(2)} / 20
                      </span>
                    </td>
                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '10px' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenStudentEditModal(st)}
                          className="btn btn-secondary btn-sm"
                          title="Modifier les notes de cet étudiant"
                          style={{ padding: '4px 8px', fontSize: 12 }}
                        >
                          <Edit3 size={14} />
                          <span style={{ marginLeft: 2 }}>Modifier</span>
                        </button>
                        {isWithNotes && (
                          <button
                            type="button"
                            onClick={() => handleDeleteStudentNotes(st)}
                            className="btn btn-danger btn-sm"
                            title="Supprimer les notes de cet étudiant"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div>
      {/* Step Selection Header */}
      <div className="card" style={{ marginBottom: 16, padding: '16px 20px' }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
          1. Sélection Académique : Année → Filière → Semestre
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px 14px', maxWidth: '850px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Année Académique</label>
            <select className="form-select" value={selectedAnnee} onChange={(e) => setSelectedAnnee(e.target.value)}>
              {annees.map(a => <option key={a.id} value={a.id}>{a.libelle}</option>)}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Filière</label>
            <select className="form-select" value={selectedFiliere} onChange={(e) => setSelectedFiliere(e.target.value)}>
              {filieres.map(f => <option key={f.id} value={f.id}>{f.code} - {f.nom}</option>)}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Semestre</label>
            <select className="form-select" value={selectedSemestre} onChange={(e) => setSelectedSemestre(e.target.value)}>
              {semestres.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
            </select>
          </div>
        </div>
      </div>

      {saveSuccess && (
        <div style={{ padding: 14, backgroundColor: '#ecfdf5', color: '#166534', borderRadius: 8, marginBottom: 20, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 size={18} />
          <span>Toutes les notes (Note de classe 40% & Note d'examen 60%) ont été enregistrées avec succès.</span>
        </div>
      )}

      {/* Grid Table Section */}
      <div className="card">
        <div className="card-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 className="card-title">Matrice & Saisie des Notes (NC 40% / Examen 60%)</h2>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                {avecNotes.length} étudiant(s) avec notes enregistrées • {sansNotes.length} étudiant(s) sans notes
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              {avecNotes.length > 0 && (
                <button onClick={handleResetNotes} className="btn btn-danger">
                  <Trash2 size={16} />
                  <span>Effacer Toutes les Notes</span>
                </button>
              )}
              <button onClick={handleSaveAll} disabled={saving} className="btn btn-primary">
                <Save size={16} />
                <span>{saving ? 'Enregistrement...' : 'Enregistrer la Matrice (40%/60%)'}</span>
              </button>
            </div>
          </div>

          {/* Search & Status Filter Tabs */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 8, borderTop: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`btn btn-sm ${activeFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              >
                Tous ({sansNotes.length + avecNotes.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('avec_notes')}
                className={`btn btn-sm ${activeFilter === 'avec_notes' ? 'btn-primary' : 'btn-secondary'}`}
                style={activeFilter === 'avec_notes' ? { backgroundColor: '#16a34a', borderColor: '#16a34a' } : { color: '#16a34a' }}
              >
                <Award size={14} style={{ marginRight: 4 }} />
                Ayant déjà des notes ({avecNotes.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('sans_notes')}
                className={`btn btn-sm ${activeFilter === 'sans_notes' ? 'btn-primary' : 'btn-secondary'}`}
                style={activeFilter === 'sans_notes' ? { backgroundColor: '#dc2626', borderColor: '#dc2626' } : { color: '#dc2626' }}
              >
                En attente de notes ({sansNotes.length})
              </button>
            </div>

            <div style={{ position: 'relative', width: 240 }}>
              <Search size={16} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Rechercher étudiant..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: 34, height: 36, fontSize: 13 }}
              />
            </div>
          </div>
        </div>

        {matieres.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>
            <AlertCircle size={24} style={{ marginBottom: 8 }} />
            <div>Aucune matière trouvée pour ce semestre et cette filière. Veuillez configurer des matières.</div>
          </div>
        ) : (
          <div style={{ padding: '0 16px 16px' }}>
            {(activeFilter === 'all' || activeFilter === 'avec_notes') && (
              renderStudentTable(filteredAvecNotes, "Étudiants Ayant Déjà des Notes", "#166534", true)
            )}
            {(activeFilter === 'all' || activeFilter === 'sans_notes') && (
              renderStudentTable(filteredSansNotes, "Étudiants En Attente de Notes", "#dc2626", false)
            )}
          </div>
        )}
      </div>

      {/* Individual Student Grade Edit Modal */}
      {editingStudent && (
        <div className="modal-overlay active">
          <div className="modal-card" style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">
                  Modification des Notes de {editingStudent.nom} {editingStudent.prenom}
                </h3>
                <div style={{ fontSize: 12, color: '#2563eb', fontWeight: 600 }}>
                  Matricule : {editingStudent.matricule}
                </div>
              </div>
              <button onClick={() => setEditingStudent(null)} className="modal-close"><X size={20} /></button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ padding: 10, backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}>
                Modifiez les notes de classe (40%) et d'examen (60%) pour chaque matière. La moyenne par matière et la moyenne générale semestrielle se calculent automatiquement en temps réel.
              </div>

              <div className="table-responsive" style={{ maxHeight: 380, overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Matière</th>
                      <th style={{ textAlign: 'center', width: 120 }}>NC (40%)</th>
                      <th style={{ textAlign: 'center', width: 120 }}>NE (60%)</th>
                      <th style={{ textAlign: 'center', width: 120 }}>Moy. Matière</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matieres.map(m => {
                      const g = studentModalGrades[m.id] || { nc: 0, ne: 0 };
                      const moyMatiere = (g.nc * 0.4) + (g.ne * 0.6);

                      return (
                        <tr key={m.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{m.nom}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>Code: {m.code} • Crédit: {m.credit || 6}</div>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="number"
                              min="0"
                              max="20"
                              step="0.25"
                              className="form-input"
                              style={{ textAlign: 'center', fontWeight: 700 }}
                              value={g.nc}
                              onChange={(e) => {
                                const val = Math.min(20, Math.max(0, parseFloat(e.target.value) || 0));
                                setStudentModalGrades(prev => ({
                                  ...prev,
                                  [m.id]: { ...(prev[m.id] || { nc: 0, ne: 0 }), nc: val }
                                }));
                              }}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="number"
                              min="0"
                              max="20"
                              step="0.25"
                              className="form-input"
                              style={{ textAlign: 'center', fontWeight: 700 }}
                              value={g.ne}
                              onChange={(e) => {
                                const val = Math.min(20, Math.max(0, parseFloat(e.target.value) || 0));
                                setStudentModalGrades(prev => ({
                                  ...prev,
                                  [m.id]: { ...(prev[m.id] || { nc: 0, ne: 0 }), ne: val }
                                }));
                              }}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`badge ${moyMatiere >= 10 ? 'badge-success' : 'badge-danger'}`} style={{ fontWeight: 800 }}>
                              {moyMatiere.toFixed(2)} / 20
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Overall Semester Average Calculation Preview */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, backgroundColor: '#f1f5f9', borderRadius: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>Moyenne Générale du Semestre :</span>
                {(() => {
                  let total = 0;
                  matieres.forEach(m => {
                    const g = studentModalGrades[m.id] || { nc: 0, ne: 0 };
                    total += (g.nc * 0.4) + (g.ne * 0.6);
                  });
                  const overallAvg = matieres.length > 0 ? total / matieres.length : 0;
                  return (
                    <span className={`badge ${overallAvg >= 10 ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 15, fontWeight: 800, padding: '6px 12px' }}>
                      {overallAvg.toFixed(2)} / 20 ({overallAvg >= 10 ? 'ADMIS' : 'AJOURNÉ'})
                    </span>
                  );
                })()}
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" onClick={() => setEditingStudent(null)} className="btn btn-secondary">
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleSaveStudentModal}
                  disabled={modalSaving}
                  className="btn btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Save size={16} />
                  <span>{modalSaving ? 'Mise à jour...' : 'Mettre à jour les notes de cet étudiant'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmationModal />
    </div>
  );
};

