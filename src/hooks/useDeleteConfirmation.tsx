import React, { useState } from 'react';
import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react';

export interface DeleteConfirmationOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  dangerText?: string;
  onConfirm: () => Promise<void> | void;
}

export function useDeleteConfirmation() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [options, setOptions] = useState<DeleteConfirmationOptions | null>(null);

  const confirmDelete = (opts: DeleteConfirmationOptions) => {
    setOptions(opts);
    setIsOpen(true);
  };

  const handleConfirm = async () => {
    if (!options) return;
    try {
      setIsLoading(true);
      await options.onConfirm();
      setIsOpen(false);
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
    } finally {
      setIsLoading(false);
      setOptions(null);
    }
  };

  const handleCancel = () => {
    if (isLoading) return;
    setIsOpen(false);
    setOptions(null);
  };

  const DeleteModalComponent: React.FC = () => {
    if (!isOpen || !options) return null;

    return (
      <div
        className="modal-overlay active"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: '70px',
          overflowY: 'auto'
        }}
        onClick={handleCancel}
      >
        <div
          className="modal-card"
          style={{
            maxWidth: 500,
            width: '90%',
            padding: 24,
            backgroundColor: '#ffffff',
            borderRadius: 16,
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid #e2e8f0',
            transform: 'none'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              backgroundColor: '#fef2f2',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <AlertTriangle size={20} />
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                  {options.title || 'Confirmation de suppression'}
                </h3>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isLoading}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4 }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Message Banner at the top near title */}
              <div style={{
                marginTop: 12,
                padding: '12px 14px',
                backgroundColor: '#fef2f2',
                borderRadius: 8,
                border: '1px solid #fecaca',
                color: '#991b1b',
                fontSize: 13,
                lineHeight: 1.5,
                fontWeight: 500
              }}>
                {options.message}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCancel}
              disabled={isLoading}
            >
              {options.cancelText || 'Annuler'}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={handleConfirm}
              disabled={isLoading}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Suppression...</span>
                </>
              ) : (
                <>
                  <Trash2 size={16} />
                  <span>{options.confirmText || 'Supprimer'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return {
    confirmDelete,
    DeleteConfirmationModal: DeleteModalComponent,
    isDeleting: isLoading
  };
}
