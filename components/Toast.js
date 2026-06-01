'use client';

import { useState, useCallback, createContext, useContext } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((msg, tipo = 'sucesso') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, msg, tipo }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div style={{ position: 'fixed', bottom: 90, left: '50%', transform: 'translateX(-50%)', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center', pointerEvents: 'none' }}>
        {toasts.map(t => (
          <div key={t.id} style={{
            background: t.tipo === 'erro' ? '#E74C5F' : '#10D9A8',
            color: t.tipo === 'erro' ? '#FFF' : '#0C2340',
            padding: '12px 20px', borderRadius: 12,
            fontFamily: "'DM Sans', sans-serif", fontSize: 14, fontWeight: 600,
            maxWidth: 360, textAlign: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
            animation: 'fadeInUp 0.3s ease',
          }}>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast deve ser usado dentro de <ToastProvider>');
  return ctx;
}
