import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastItem[];
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
  toast: {
    success: (message: string, title?: string, duration?: number) => void;
    error: (message: string, title?: string, duration?: number) => void;
    info: (message: string, title?: string, duration?: number) => void;
    warning: (message: string, title?: string, duration?: number) => void;
  };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type, message, title, duration = 4000 }: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const newToast: ToastItem = { id, type, message, title, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: useCallback(
      (message: string, title = 'Succès', duration = 4000) => {
        showToast({ type: 'success', message, title, duration });
      },
      [showToast]
    ),
    error: useCallback(
      (message: string, title = 'Erreur', duration = 5000) => {
        showToast({ type: 'error', message, title, duration });
      },
      [showToast]
    ),
    info: useCallback(
      (message: string, title = 'Information', duration = 4000) => {
        showToast({ type: 'info', message, title, duration });
      },
      [showToast]
    ),
    warning: useCallback(
      (message: string, title = 'Attention', duration = 4500) => {
        showToast({ type: 'warning', message, title, duration });
      },
      [showToast]
    )
  };

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast, toast }}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextType {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// Toast floating container component
const ToastContainer: React.FC<{
  toasts: ToastItem[];
  onRemove: (id: string) => void;
}> = ({ toasts, onRemove }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="toast-container"
      style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 999999,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        maxWidth: 420,
        width: 'calc(100vw - 40px)',
        pointerEvents: 'none'
      }}
    >
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} onRemove={() => onRemove(t.id)} />
      ))}
    </div>
  );
};

const ToastCard: React.FC<{
  toast: ToastItem;
  onRemove: () => void;
}> = ({ toast, onRemove }) => {
  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle2 size={20} color="#16a34a" />;
      case 'error':
        return <AlertCircle size={20} color="#dc2626" />;
      case 'warning':
        return <AlertTriangle size={20} color="#d97706" />;
      case 'info':
      default:
        return <Info size={20} color="#2563eb" />;
    }
  };

  const getStyles = () => {
    switch (toast.type) {
      case 'success':
        return {
          background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
          borderColor: '#86efac',
          textColor: '#14532d',
          titleColor: '#166534',
          progressColor: '#22c55e',
          iconBg: '#dcfce7'
        };
      case 'error':
        return {
          background: 'linear-gradient(135deg, #ffffff 0%, #fef2f2 100%)',
          borderColor: '#fca5a5',
          textColor: '#7f1d1d',
          titleColor: '#991b1b',
          progressColor: '#ef4444',
          iconBg: '#fee2e2'
        };
      case 'warning':
        return {
          background: 'linear-gradient(135deg, #ffffff 0%, #fffbeb 100%)',
          borderColor: '#fde68a',
          textColor: '#78350f',
          titleColor: '#92400e',
          progressColor: '#f59e0b',
          iconBg: '#fef3c7'
        };
      case 'info':
      default:
        return {
          background: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)',
          borderColor: '#bfdbfe',
          textColor: '#1e3a8a',
          titleColor: '#1e40af',
          progressColor: '#3b82f6',
          iconBg: '#dbeafe'
        };
    }
  };

  const style = getStyles();

  return (
    <div
      className="toast-item"
      style={{
        pointerEvents: 'auto',
        background: style.background,
        border: `1px solid ${style.borderColor}`,
        borderRadius: 12,
        padding: '12px 16px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.06)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        position: 'relative',
        overflow: 'hidden',
        animation: 'toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
      }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: '50%',
          backgroundColor: style.iconBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: 2
        }}
      >
        {getIcon()}
      </div>

      <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
        {toast.title && (
          <div
            style={{
              fontWeight: 700,
              fontSize: 13.5,
              color: style.titleColor,
              marginBottom: 2
            }}
          >
            {toast.title}
          </div>
        )}
        <div
          style={{
            fontSize: 12.5,
            lineHeight: 1.45,
            color: style.textColor,
            fontWeight: 500,
            wordBreak: 'break-word'
          }}
        >
          {toast.message}
        </div>
      </div>

      <button
        type="button"
        onClick={onRemove}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: '#94a3b8',
          padding: 4,
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = '#334155')}
        onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
        title="Fermer"
      >
        <X size={16} />
      </button>

      {/* Progress bar animation */}
      {toast.duration && toast.duration > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            height: 3,
            backgroundColor: style.progressColor,
            animation: `toastProgress ${toast.duration}ms linear forwards`,
            width: '100%'
          }}
        />
      )}
    </div>
  );
};
