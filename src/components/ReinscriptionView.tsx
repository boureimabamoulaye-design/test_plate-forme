import React, { useEffect, useState } from 'react';
import { UserPlus, Users, ArrowRight } from 'lucide-react';
import { AnneeAcademique, Filiere } from '../types';
import { useToast } from '../context/ToastContext';

export const ReinscriptionView: React.FC = () => {
  const { toast } = useToast();
  const [type, setType] = useState<'individuel' | 'groupe'>('individuel');

  const [annees, setAnnees] = useState<AnneeAcademique[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [etudiants, setEtudiants] = useState<any[]>([]);

  const [selectedEtudiantId, setSelectedEtudiantId] = useState('');
  const [selectedFiliereSourceId, setSelectedFiliereSourceId] = useState('');
  const [selectedNouvelleFiliereId, setSelectedNouvelleFiliereId] = useState('');
  const [selectedNouvelleAnneeId, setSelectedNouvelleAnneeId] = useState('');
  const [motif, setMotif] = useState('Passage en année supérieure');

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchOptions = async () => {
    try {
      const res = await fetch('/api/admin/reinscriptions/options');
      const json = await res.json();
      setAnnees(json.annees);
      setFilieres(json.filieres);
      setEtudiants(json.etudiants);

      if (json.annees.length > 0) setSelectedNouvelleAnneeId(String(json.annees[0].id));
      if (json.filieres.length > 0) {
        setSelectedFiliereSourceId(String(json.filieres[0].id));
        setSelectedNouvelleFiliereId(String(json.filieres[0].id));
      }
      if (json.etudiants.length > 0) setSelectedEtudiantId(String(json.etudiants[0].id));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    try {
      const res = await fetch('/api/admin/reinscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          etudiant_id: selectedEtudiantId,
          filiere_source_id: selectedFiliereSourceId,
          nouvelle_filiere_id: selectedNouvelleFiliereId,
          nouvelle_annee_id: selectedNouvelleAnneeId,
          motif
        })
      });

      const json = await res.json();
      if (json.success) {
        const successText = `Réinscription réussie pour ${json.count} étudiant(s). Nouvelle inscription et suivi financier initialisés.`;
        setMessage({
          type: 'success',
          text: successText
        });
        toast.success(successText, 'Réinscription Validée');
      } else {
        const errText = json.error || 'Échec de la réinscription.';
        setMessage({ type: 'error', text: errText });
        toast.error(errText);
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Erreur serveur.' });
      toast.error('Erreur réseau lors de la réinscription.');
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>Module de Réinscription Académique</h2>
        <p style={{ fontSize: 13, color: '#64748b' }}>
          Conserve l'historique de l'ancienne inscription et génère une nouvelle inscription distincte (nouvelle année, nouveau programme, nouveau reste à payer).
        </p>
      </div>

      {message && (
        <div style={{
          padding: 16,
          borderRadius: 8,
          marginBottom: 20,
          fontWeight: 600,
          backgroundColor: message.type === 'success' ? '#ecfdf5' : '#fef2f2',
          border: `1px solid ${message.type === 'success' ? '#86efac' : '#fca5a5'}`,
          color: message.type === 'success' ? '#166534' : '#991b1b'
        }}>
          {message.text}
        </div>
      )}

      <div className="card">
        {/* Toggle Mode */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid #e2e8f0' }}>
          <button
            type="button"
            onClick={() => setType('individuel')}
            className={`btn ${type === 'individuel' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <UserPlus size={16} />
            <span>Réinscription Individuelle</span>
          </button>
          <button
            type="button"
            onClick={() => setType('groupe')}
            className={`btn ${type === 'groupe' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Users size={16} />
            <span>Réinscription par Classe / Groupe</span>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {type === 'individuel' ? (
            <div className="form-group">
              <label className="form-label">Sélectionner l'Étudiant *</label>
              <select
                className="form-select"
                value={selectedEtudiantId}
                onChange={(e) => setSelectedEtudiantId(e.target.value)}
              >
                {etudiants.map(e => (
                  <option key={e.id} value={e.id}>{e.nom} {e.prenom} ({e.matricule})</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">Sélectionner la Classe / Filière d'Origine *</label>
              <select
                className="form-select"
                value={selectedFiliereSourceId}
                onChange={(e) => setSelectedFiliereSourceId(e.target.value)}
              >
                {filieres.map(f => (
                  <option key={f.id} value={f.id}>{f.code} - {f.nom}</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Nouvelle Année Académique *</label>
              <select
                className="form-select"
                value={selectedNouvelleAnneeId}
                onChange={(e) => setSelectedNouvelleAnneeId(e.target.value)}
              >
                {annees.map(a => (
                  <option key={a.id} value={a.id}>{a.libelle} {a.est_active === 1 ? '(En cours)' : ''}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Nouvelle Filière / Programme *</label>
              <select
                className="form-select"
                value={selectedNouvelleFiliereId}
                onChange={(e) => setSelectedNouvelleFiliereId(e.target.value)}
              >
                {filieres.map(f => (
                  <option key={f.id} value={f.id}>{f.code} - {f.nom}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Motif ou Commentaire de Réinscription</label>
            <input
              type="text"
              className="form-input"
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              placeholder="ex: Passage en Licence 2, Redoublement..."
            />
          </div>

          {message && (
            <div style={{
              padding: 14,
              borderRadius: 8,
              marginTop: 16,
              fontWeight: 600,
              backgroundColor: message.type === 'success' ? '#ecfdf5' : '#fef2f2',
              border: `1px solid ${message.type === 'success' ? '#86efac' : '#fca5a5'}`,
              color: message.type === 'success' ? '#166534' : '#991b1b',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}>
              {message.text}
            </div>
          )}

          <div style={{ marginTop: 20, textAlign: 'right' }}>
            <button type="submit" className="btn btn-primary btn-lg">
              <span>Valider la Réinscription</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
