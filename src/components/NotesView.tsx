import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertCircle, Trash2 } from 'lucide-react';
import { AnneeAcademique, Filiere, Semestre, Matiere } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';

interface StudentGradeRow {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  notes: Record<number, { note_classe?: number; note_examen?: number; note?: number }>;
}

export const NotesView: React.FC = () => {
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

  // Editing state for matrix grades:
  // nc_${studentId}_${matiereId} -> Note de Classe (40%)
  // ne_${studentId}_${matiereId} -> Note d'Examen (60%)
  const [gradesState, setGradesState] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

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
        fetchGrid();
      }
    } catch (err) {
      console.error(err);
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
          fetchGrid();
        } else {
          alert(json.error || 'Erreur lors de la réinitialisation.');
        }
      }
    });
  };

  const renderStudentTable = (students: StudentGradeRow[], title: string, titleColor: string) => (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: titleColor, marginBottom: 8 }}>
        {title} ({students.length})
      </div>
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '170px', padding: '8px 10px' }}>Étudiant</th>
              {matieres.map(m => (
                <th key={m.id} style={{ textAlign: 'center', minWidth: '115px', padding: '8px 4px' }}>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>{m.code}</div>
                  <div style={{ fontSize: 9, color: '#475569', fontWeight: 600 }}>NC 40% | NE 60%</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map(st => (
              <tr key={st.id}>
                <td style={{ padding: '8px 10px' }}>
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div>
      {/* Step Selection Header - Compact & Adaptive */}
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
        <div className="card-header">
          <div>
            <h2 className="card-title">Matrice de Saisie des Notes (Note de Classe 40% / Examen 60%)</h2>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              {sansNotes.length} étudiant(s) sans notes • {avecNotes.length} étudiant(s) avec notes enregistrées
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {avecNotes.length > 0 && (
              <button onClick={handleResetNotes} className="btn btn-danger">
                <Trash2 size={16} />
                <span>Effacer les Notes</span>
              </button>
            )}
            <button onClick={handleSaveAll} disabled={saving} className="btn btn-primary">
              <Save size={16} />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer les Notes (40%/60%)'}</span>
            </button>
          </div>
        </div>

        {matieres.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>
            <AlertCircle size={24} style={{ marginBottom: 8 }} />
            <div>Aucune matière trouvée pour ce semestre et cette filière. Veuillez configurer des matières.</div>
          </div>
        ) : (
          <div>
            {sansNotes.length > 0 && renderStudentTable(sansNotes, "Étudiants Sans Notes Enregistrées", "#dc2626")}
            {avecNotes.length > 0 && renderStudentTable(avecNotes, "Étudiants Ayant Déjà des Notes", "#166534")}
          </div>
        )}
      </div>

      <DeleteConfirmationModal />
    </div>
  );
};
