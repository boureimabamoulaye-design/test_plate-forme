import React, { useEffect, useState } from 'react';
import { RotateCcw, Trash2, AlertTriangle } from 'lucide-react';
import { CorbeilleItem } from '../types';

export const CorbeilleView: React.FC = () => {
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
        fetchCorbeille();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePermanentDelete = async (id: number) => {
    if (!confirm('ATTENTION : Cette suppression est définitive et irréversible. Continuer ?')) return;
    try {
      await fetch(`/api/admin/corbeille/${id}/permanent`, { method: 'DELETE' });
      fetchCorbeille();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Corbeille de Recyclage</h2>
        <p style={{ fontSize: 13, color: '#64748b' }}>
          Consultez les éléments supprimés, restaurez-les en un clic ou purgez-les définitivement.
        </p>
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
                            onClick={() => handlePermanentDelete(item.id)}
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
    </div>
  );
};
