// =============================================================================
// ConfirmDialog — generic confirm modal (used for Discard, navigation, etc.)
// =============================================================================
import React, { useEffect } from 'react';
import './ConfirmDialog.scss';

export default function ConfirmDialog({ open, title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'default', onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onCancel?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="lf-modal-backdrop" onClick={onCancel}>
      <div className={`lf-confirm lf-confirm--${tone}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3 className="lf-confirm__title">{title}</h3>
        <div className="lf-confirm__body">{body}</div>
        <div className="lf-confirm__actions">
          <button className="lf-btn lf-btn--ghost" type="button" onClick={onCancel}>{cancelLabel}</button>
          <button className={`lf-btn ${tone === 'danger' ? 'lf-btn--danger-ghost' : 'lf-btn--primary'}`} type="button" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
