'use client';

import { ToastNotification } from '@carbon/react';

export interface ToastMessage {
  id: string;
  kind: 'error' | 'success' | 'warning' | 'info';
  title: string;
  subtitle?: string;
}

interface EquipmentToastProps {
  toasts: ToastMessage[];
  onClose: (id: string) => void;
}

export default function EquipmentToast({ toasts, onClose }: EquipmentToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div style={{ position: 'fixed', top: 72, right: 16, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
      {toasts.map((t) => (
        <ToastNotification
          key={t.id}
          kind={t.kind}
          title={t.title}
          subtitle={t.subtitle}
          timeout={5000}
          onClose={() => { onClose(t.id); return false; }}
        />
      ))}
    </div>
  );
}
