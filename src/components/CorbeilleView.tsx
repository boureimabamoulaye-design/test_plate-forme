import React, { useEffect, useState } from 'react';
import { RotateCcw, Trash2, AlertTriangle } from 'lucide-react';
import { CorbeilleItem } from '../types';
import { useDeleteConfirmation } from '../hooks/useDeleteConfirmation';
import { useToast } from '../context/ToastContext';

export const CorbeilleView: React.FC = () => {
  const { toast } = useToast();
  const { confirmDelete, DeleteConfirmationModal } = useDeleteConfirmation();
  const [items, setItems] = useState<CorbeilleItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCorbeille = async () => {
    try {
      const res = await fetch('/api/admin/corbeille');
      const json = await res.json();
      setItems(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCorbeille();
  }, []);

  const handleRestore = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/corbeille/${id}/restore`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        toast.success("L'élément a été restauré avec succès dans son module d'origine !", 'Restauration Réussie');
        fetchCorbeille();
      } else {
        toast.error(json.error || "Impossible de restaurer cet élément.");
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur réseau.');
    }
  };

  const handlePermanentDelete = (item: CorbeilleItem, previewText: string) => {
    confirmDelete({
      title: 'Purge définitive d\'un élément',
      message: `ATTENTION : Êtes-vous sûr de vouloir purger définitivement l'élément "${previewText}" (Table : ${item.table_origine}) ? Cette action supprime définitivement l'enregistrement de la base de données.`,
      confirmText: 'Purger définitivement',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/corbeille/${item.id}/permanent`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          toast.success("L'élément a été purgé définitivement de la base de données.");
          fetchCorbeille();
        } else {
          toast.error(json.error || "Erreur lors de la purge.");
        }
      }
    });
  };

  const handleEmptyTrash = () => {
    confirmDelete({
      title: 'Vider intégralement la corbeille',
      message: `ATTENTION DANGER : Vous allez purger DÉFINITIVEMENT les ${items.length} élément(s) actuellement présents dans la corbeille. Tous ces enregistrements seront effacés de la base de données sans possibilité de restauration.`,
      confirmText: 'Vider toute la corbeille',
      onConfirm: async () => {
        const res = await fetch('/api/admin/corbeille/empty', { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          toast.success("La corbeille a été vidée intégralement.");
          fetchCorbeille();
        } else {
          toast.error(json.error || "Erreur lors de la vidange.");
        }
      }
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Corbeille de Recyclage</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>
            Consultez les éléments supprimés, restaurez-les en un clic ou purgez-les définitivement.
          </p>
        </div>
        {items.length > 0 && (
          <button onClick={handleEmptyTrash} className="btn btn-danger btn-sm" style={{ whiteSpace: 'nowrap' }}>
            <Trash2 size={16} />
            <span>Vider la Corbeille</span>
          </button>
        )}
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date de Suppression</th>
                <th>Table d'Origine</th>
                <th>Supprimé par</th>
                <th>Aperçu des Données Archiver</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20 }}>Chargement de la corbeille...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20 }}>La corbeille est actuellement vide.</td></tr>
              ) : (
                items.map((item) => {
                  let parsedPreview = item.donnees_json;
                  try {
                    const obj = JSON.parse(item.donnees_json);
                    parsedPreview = obj.nom ? `${obj.nom} ${obj.prenom || ''}` : obj.code ? `${obj.code} - ${obj.nom || ''}` : JSON.stringify(obj);
                  } catch {}

                  return (
                    <tr key={item.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12, color: '#64748b' }}>
                        {new Date(item.date_suppression).toLocaleString('fr-FR')}
                      </td>
                      <td>
                        <span className="badge badge-warning">{item.table_origine}</span>
                      </td>
                      <td>{item.supprime_par}</td>
                      <td style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>
                        {parsedPreview}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleRestore(item.id)}
                            className="btn btn-primary btn-sm"
                            title="Restaurer l'élément dans sa table d'origine"
                          >
                            <RotateCcw size={14} />
                            <span>Restaurer</span>
                          </button>

                          <button
                            onClick={() => handlePermanentDelete(item, parsedPreview)}
                            className="btn btn-danger btn-sm"
                            title="Purger définitivement"
                          >
                            <Trash2 size={14} />
                            <span>Purger</span>
                          </button>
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

      <DeleteConfirmationModal />
    </div>
  );
};
