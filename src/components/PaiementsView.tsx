import React, { useEffect, useState } from 'react';
import { Plus, History, Edit, Trash2, Search, X } from 'lucide-react';
import { InscriptionPaiement } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';
import { useToast } from '../context/ToastContext';

export const PaiementsView: React.FC = () => {
  const { toast } = useToast();
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [inscriptions, setInscriptions] = useState<InscriptionPaiement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Payment Add Modal
  const [selectedIns, setSelectedIns] = useState<InscriptionPaiement | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [recuNum, setRecuNum] = useState<string>('');

  // History Modal
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Payment Edit Modal
  const [editingPayment, setEditingPayment] = useState<{ id: number; montant: number; recu_num: string } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const fetchPaiements = async (selectedId?: number) => {
    try {
      const res = await fetch('/api/admin/paiements');
      const json: InscriptionPaiement[] = await res.json();
      setInscriptions(json);

      const targetId = selectedId !== undefined ? selectedId : selectedIns?.inscription_id;
      if (targetId !== undefined) {
        const updated = json.find((item: InscriptionPaiement) => item.inscription_id === targetId);
        if (updated) setSelectedIns(updated);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaiements();
  }, []);

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIns || paymentAmount <= 0) return;

    try {
      const res = await fetch('/api/admin/paiements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inscription_id: selectedIns.inscription_id,
          etudiant_id: selectedIns.etudiant_id,
          montant: paymentAmount,
          recu_num: recuNum
        })
      });
      const json = await res.json();
      if (json.success) {
        setShowAddModal(false);
        setShowGlobalAddModal(false);
        toast.success(`Le versement de ${paymentAmount.toLocaleString()} FCFA (Reçu ${recuNum}) a été enregistré avec succès !`, 'Paiement Enregistré');
        setPaymentAmount(0);
        setRecuNum('');
        await fetchPaiements();
      } else {
        toast.error(json.error || 'Erreur lors de l\'enregistrement du paiement.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau.');
    }
  };

  const handleUpdatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment || editingPayment.montant <= 0) return;

    try {
      const res = await fetch(`/api/admin/paiements/${editingPayment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          montant: editingPayment.montant,
          recu_num: editingPayment.recu_num
        })
      });
      const json = await res.json();
      if (json.success) {
        setShowEditModal(false);
        toast.success(`Le versement a été mis à jour (${editingPayment.montant.toLocaleString()} FCFA).`, 'Paiement Modifié');
        setEditingPayment(null);
        await fetchPaiements(selectedIns?.inscription_id);
      } else {
        toast.error(json.error || 'Erreur lors de la modification.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau.');
    }
  };

  const handleDeletePayment = (paymentId: number, montant: number, recuNum: string) => {
    confirmDelete({
      title: 'Annuler / Supprimer un versement',
      message: `Voulez-vous vraiment annuler le versement de ${montant.toLocaleString()} FCFA (Reçu N° ${recuNum}) ? Le solde restant de l'étudiant sera réajusté.`,
      confirmText: 'Annuler ce versement',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/paiements/${paymentId}`, {
          method: 'DELETE'
        });
        const json = await res.json();
        if (json.success) {
          toast.success(`Le versement de ${montant.toLocaleString()} FCFA a été annulé.`);
          await fetchPaiements(selectedIns?.inscription_id);
        } else {
          toast.error(json.error || 'Erreur lors de la suppression.');
        }
      }
    });
  };

  const openAddPayment = (ins: InscriptionPaiement) => {
    setSelectedIns(ins);
    setPaymentAmount(ins.reste > 0 ? ins.reste : 0);
    setRecuNum(`REC-${Date.now().toString().slice(-6)}`);
    setShowAddModal(true);
  };

  // Global New Payment Modal
  const [showGlobalAddModal, setShowGlobalAddModal] = useState(false);
  const [selectedGlobalInsId, setSelectedGlobalInsId] = useState<string>('');

  const openGlobalAddPayment = () => {
    // Select first inscription with remaining balance if available
    const firstWithReste = inscriptions.find(i => i.reste > 0) || inscriptions[0];
    if (firstWithReste) {
      setSelectedIns(firstWithReste);
      setSelectedGlobalInsId(String(firstWithReste.inscription_id));
      setPaymentAmount(firstWithReste.reste > 0 ? firstWithReste.reste : 0);
    } else {
      setSelectedIns(null);
      setSelectedGlobalInsId('');
      setPaymentAmount(0);
    }
    setRecuNum(`REC-${Date.now().toString().slice(-6)}`);
    setShowGlobalAddModal(true);
  };

  const handleGlobalSelectChange = (insIdStr: string) => {
    setSelectedGlobalInsId(insIdStr);
    const ins = inscriptions.find(i => String(i.inscription_id) === insIdStr);
    if (ins) {
      setSelectedIns(ins);
      setPaymentAmount(ins.reste > 0 ? ins.reste : 0);
    } else {
      setSelectedIns(null);
      setPaymentAmount(0);
    }
  };

  const openHistory = (ins: InscriptionPaiement) => {
    setSelectedIns(ins);
    setShowHistoryModal(true);
  };

  const openEditPayment = (p: { id: number; montant: number; recu_num: string }) => {
    setEditingPayment({ ...p });
    setShowEditModal(true);
  };

  const filteredInscriptions = inscriptions.filter((i) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    return (
      i.etudiant_nom.toLowerCase().includes(term) ||
      i.etudiant_prenom.toLowerCase().includes(term) ||
      i.matricule.toLowerCase().includes(term) ||
      i.filiere_nom.toLowerCase().includes(term) ||
      i.filiere_code.toLowerCase().includes(term) ||
      i.annee_academique.toLowerCase().includes(term)
    );
  });

  return (
    <div>
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Gestion des Paiements par Filière & Réinscription</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>
            Suivi financier automatique par inscription : chaque filière de l'étudiant apparaît séparément avec son montant et son reste à payer.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Search Input */}
          <div style={{ position: 'relative', width: 260 }}>
            <input
              type="text"
              className="form-input"
              placeholder="Rechercher étudiant, filière..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: 34 }}
            />
            <Search size={16} style={{ position: 'absolute', left: 10, top: 11, color: '#94a3b8' }} />
          </div>

          <button onClick={openGlobalAddPayment} className="btn btn-primary">
            <Plus size={16} />
            <span>Nouveau Paiement</span>
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Matricule & Étudiant</th>
                <th>Filière Inscrite</th>
                <th>Année Académique</th>
                <th>Prix Total Filière</th>
                <th>Total Payé</th>
                <th>Reste à Payer</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 20 }}>Chargement des données de paiement...</td></tr>
              ) : filteredInscriptions.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 20 }}>Aucune inscription trouvée.</td></tr>
              ) : (
                filteredInscriptions.map((i) => (
                  <tr key={i.inscription_id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{i.etudiant_nom} {i.etudiant_prenom}</div>
                      <div style={{ fontSize: 12, color: '#2563eb' }}>{i.matricule}</div>
                    </td>
                    <td>
                      <span className="badge badge-blue">{i.filiere_code}</span>
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{i.filiere_nom}</div>
                    </td>
                    <td>{i.annee_academique}</td>
                    <td style={{ fontWeight: 700 }}>{i.prix_filiere.toLocaleString()} FCFA</td>
                    <td style={{ color: '#15803d', fontWeight: 700 }}>
                      {i.total_paye.toLocaleString()} FCFA
                    </td>
                    <td>
                      {i.reste === 0 ? (
                        <span className="badge badge-success">Solde Réglé</span>
                      ) : (
                        <span className="badge badge-danger">
                          Reste : {i.reste.toLocaleString()} FCFA
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => openHistory(i)}
                          className="btn btn-secondary btn-sm"
                          title="Voir l'historique et modifier les versements"
                        >
                          <History size={14} />
                          <span>Historique ({i.historique_paiements.length})</span>
                        </button>

                        <button
                          onClick={() => openAddPayment(i)}
                          className="btn btn-primary btn-sm"
                          disabled={i.reste === 0}
                          title="Ajouter un versement pour cette filière"
                        >
                          <Plus size={14} />
                          <span>Verser</span>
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

      {/* Global Add Payment Modal */}
      {showGlobalAddModal && (
        <div className="modal-overlay active">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Enregistrer un Nouveau Paiement</h3>
              <button onClick={() => setShowGlobalAddModal(false)} className="modal-close"><X size={20} /></button>
            </div>

            <form onSubmit={async (e) => {
              await handleAddPayment(e);
              setShowGlobalAddModal(false);
            }}>
              <div className="form-group">
                <label className="form-label">Sélectionner l'Étudiant & la Filière *</label>
                <select
                  required
                  className="form-select"
                  value={selectedGlobalInsId}
                  onChange={(e) => handleGlobalSelectChange(e.target.value)}
                >
                  <option value="">-- Sélectionner un étudiant inscrit --</option>
                  {inscriptions.map((i) => (
                    <option key={i.inscription_id} value={i.inscription_id}>
                      {i.etudiant_nom} {i.etudiant_prenom} ({i.matricule}) - {i.filiere_code} [Reste: {i.reste.toLocaleString()} FCFA]
                    </option>
                  ))}
                </select>
              </div>

              {selectedIns && (
                <div style={{ padding: 12, backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, marginBottom: 16, fontSize: 12.5, lineHeight: 1.6 }}>
                  <div><strong>Étudiant :</strong> {selectedIns.etudiant_nom} {selectedIns.etudiant_prenom} ({selectedIns.matricule})</div>
                  <div><strong>Filière Concernée :</strong> <span style={{ color: '#2563eb', fontWeight: 700 }}>{selectedIns.filiere_nom} ({selectedIns.filiere_code})</span></div>
                  <div><strong>Prix Filière :</strong> {selectedIns.prix_filiere.toLocaleString()} FCFA</div>
                  <div><strong>Montant Déjà Réglé :</strong> {selectedIns.total_paye.toLocaleString()} FCFA</div>
                  <div style={{ color: selectedIns.reste > 0 ? '#b91c1c' : '#15803d', fontWeight: 700, marginTop: 4 }}>
                    Reste à payer : {selectedIns.reste.toLocaleString()} FCFA
                  </div>
                </div>
              )}

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Numéro de Reçu *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={recuNum}
                    onChange={(e) => setRecuNum(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Montant du Versement (FCFA) *</label>
                  <input
                    type="number"
                    required
                    min="1000"
                    max={selectedIns ? selectedIns.reste : undefined}
                    className="form-input"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    disabled={!selectedIns || selectedIns.reste === 0}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
                <button type="button" onClick={() => setShowGlobalAddModal(false)} className="btn btn-secondary">Annuler</button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!selectedIns || selectedIns.reste === 0 || paymentAmount <= 0}
                >
                  Enregistrer le Paiement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showAddModal && selectedIns && (
        <div className="modal-overlay active">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Nouveau Versement pour {selectedIns.filiere_code}</h3>
              <button onClick={() => setShowAddModal(false)} className="modal-close"><X size={20} /></button>
            </div>

            <div style={{ padding: 12, backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, marginBottom: 16, fontSize: 12.5, lineHeight: 1.6 }}>
              <div><strong>Étudiant :</strong> {selectedIns.etudiant_nom} {selectedIns.etudiant_prenom} ({selectedIns.matricule})</div>
              <div><strong>Filière Concernée :</strong> <span style={{ color: '#2563eb', fontWeight: 700 }}>{selectedIns.filiere_nom} ({selectedIns.filiere_code})</span></div>
              <div><strong>Prix Filière :</strong> {selectedIns.prix_filiere.toLocaleString()} FCFA</div>
              <div><strong>Montant Déjà Réglé :</strong> {selectedIns.total_paye.toLocaleString()} FCFA</div>
              <div style={{ color: '#b91c1c', fontWeight: 700, marginTop: 4 }}>
                Reste à payer : {selectedIns.reste.toLocaleString()} FCFA
              </div>
            </div>

            <form onSubmit={handleAddPayment}>
              <div className="form-group">
                <label className="form-label">Numéro de Reçu *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={recuNum}
                  onChange={(e) => setRecuNum(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Montant du Versement (FCFA) *</label>
                <input
                  type="number"
                  required
                  min="1000"
                  max={selectedIns.reste}
                  className="form-input"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary">Annuler</button>
                <button type="submit" className="btn btn-primary">Enregistrer le Paiement</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment History & Management Modal */}
      {showHistoryModal && selectedIns && (
        <div className="modal-overlay active">
          <div className="modal-card" style={{ maxWidth: 650 }}>
            <div className="modal-header">
              <h3 className="modal-title">Versements : {selectedIns.filiere_code} - {selectedIns.etudiant_nom}</h3>
              <button onClick={() => setShowHistoryModal(false)} className="modal-close"><X size={20} /></button>
            </div>

            <div style={{ marginBottom: 14, fontSize: 12.5, color: '#475569' }}>
              Filière : <strong>{selectedIns.filiere_nom}</strong> | Année : <strong>{selectedIns.annee_academique}</strong> |
              Prix : <strong>{selectedIns.prix_filiere.toLocaleString()} FCFA</strong>
            </div>

            <div className="table-responsive" style={{ maxHeight: 320 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>N° Reçu</th>
                    <th>Date & Heure</th>
                    <th>Montant Versé</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedIns.historique_paiements.length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 16 }}>Aucun versement enregistré pour cette filière.</td></tr>
                  ) : (
                    selectedIns.historique_paiements.map((p) => (
                      <tr key={p.id}>
                        <td><strong style={{ color: '#2563eb' }}>{p.recu_num || 'N/A'}</strong></td>
                        <td>{new Date(p.date_paiement).toLocaleString('fr-FR')}</td>
                        <td style={{ color: '#15803d', fontWeight: 700 }}>
                          {p.montant.toLocaleString()} FCFA
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => openEditPayment(p)}
                              className="btn btn-secondary btn-sm"
                              title="Modifier ce versement"
                            >
                              <Edit size={13} />
                              <span>Modifier</span>
                            </button>
                            <button
                              onClick={() => handleDeletePayment(p.id, p.montant, p.recu_num || 'N/A')}
                              className="btn btn-danger btn-sm"
                              title="Annuler/Supprimer ce versement"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 13 }}>
                Total versé : <strong style={{ color: '#15803d' }}>{selectedIns.total_paye.toLocaleString()} FCFA</strong>
              </div>
              <button onClick={() => setShowHistoryModal(false)} className="btn btn-secondary">Fermer</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Payment Modal */}
      {showEditModal && editingPayment && (
        <div className="modal-overlay active" style={{ zIndex: 1100 }}>
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Modifier le Versement</h3>
              <button onClick={() => setShowEditModal(false)} className="modal-close"><X size={20} /></button>
            </div>

            <form onSubmit={handleUpdatePayment}>
              <div className="form-group">
                <label className="form-label">Numéro de Reçu *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={editingPayment.recu_num}
                  onChange={(e) => setEditingPayment({ ...editingPayment, recu_num: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Nouveau Montant (FCFA) *</label>
                <input
                  type="number"
                  required
                  min="1000"
                  className="form-input"
                  value={editingPayment.montant}
                  onChange={(e) => setEditingPayment({ ...editingPayment, montant: Number(e.target.value) })}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">Annuler</button>
                <button type="submit" className="btn btn-primary">Enregistrer la Modification</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteConfirmationModal />
    </div>
  );
};
