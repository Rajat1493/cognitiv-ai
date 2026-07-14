'use client';

import * as React from 'react';
import { createContext, useCallback, useContext, useState } from 'react';
import Icon from './Icon';

type Toast = { id: number; msg: string; kind?: 'success' | 'error' };

const ToastCtx = createContext<{ push: (msg: string, kind?: 'success' | 'error') => void } | null>(
  null,
);

export function ToasterProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="bo-toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className="bo-toast">
            <Icon
              name={t.kind === 'error' ? 'alert' : 'check'}
              size={18}
              color={t.kind === 'error' ? 'var(--bo-danger)' : 'var(--bo-success)'}
            />
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) {
    return { push: (_msg: string, _kind?: 'success' | 'error') => {} };
  }
  return ctx;
}
