import React, { useEffect } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { Toast as ToastType } from '../../types';

const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useAppStore();

  return (
    <div className="fixed bottom-5 right-5 flex flex-col gap-2 z-50 pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
      ))}
    </div>
  );
};

const STYLES: Record<string, { bg: string; border: string; icon: string; iconBg: string }> = {
  success: {
    bg: 'white',
    border: '#86efac',
    icon: '✓',
    iconBg: '#22c55e',
  },
  error: {
    bg: 'white',
    border: '#fca5a5',
    icon: '✕',
    iconBg: '#ef4444',
  },
  info: {
    bg: 'white',
    border: 'var(--border)',
    icon: '◆',
    iconBg: 'var(--orange)',
  },
};

const ToastItem: React.FC<{ toast: ToastType; onRemove: (id: string) => void }> = ({
  toast,
  onRemove,
}) => {
  useEffect(() => {
    const t = setTimeout(() => onRemove(toast.id), 3200);
    return () => clearTimeout(t);
  }, [toast.id, onRemove]);

  const s = STYLES[toast.type];

  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl pointer-events-auto cursor-pointer"
      style={{
        background: s.bg,
        border: `1.5px solid ${s.border}`,
        boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
        animation: 'slideUp 0.25s ease forwards',
        minWidth: 220,
        maxWidth: 300,
      }}
      onClick={() => onRemove(toast.id)}
      role="alert"
    >
      <div
        className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-white text-xs font-bold"
        style={{ background: s.iconBg }}
      >
        {s.icon}
      </div>
      <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
        {toast.message}
      </span>
    </div>
  );
};

export default ToastContainer;
