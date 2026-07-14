// =============================================================================
// PublishDialog — Story #1B AC6. Reason + e-signature.
// Replace <ESignatureField /> with your real e-sig component.
// =============================================================================
import React, { useEffect, useState } from 'react';
import './PublishDialog.scss';

export default function PublishDialog({ open, hasErrors, errorCount, onCancel, onPublish }) {
  const [reason, setReason] = useState('');
  const [eSignatureToken, setESignatureToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (open) {
      setReason(''); setESignatureToken(''); setSubmitting(false); setServerError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape' && !submitting) onCancel?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const submit = async () => {
    setServerError(''); setSubmitting(true);
    try {
      await onPublish({ reasonForChange: reason, eSignatureToken });
    } catch (e) {
      setServerError(e?.message || 'Publish failed.');
      setSubmitting(false);
    }
  };

  return (
    <div className="lf-modal-backdrop" onClick={(e) => !submitting && e.target === e.currentTarget && onCancel?.()}>
      <div className="lf-publish" role="dialog" aria-modal="true">
        <h3 className="lf-publish__title">Publish lifecycle template</h3>
        <p className="lf-publish__intro">
          Publishing creates an immutable, audited version. Provide a reason for change and complete the e-signature to continue.
        </p>

        {hasErrors && (
          <div className="lf-publish__warn">
            <strong>{errorCount} validation issue{errorCount === 1 ? '' : 's'} will likely be rejected by the server.</strong>
            Review the warnings banner before publishing — the server will re-validate at submit time.
          </div>
        )}

        <label className="lf-label">
          Reason for change <span className="lf-publish__req">*</span>
          <textarea
            className="lf-textarea"
            rows={3}
            placeholder="e.g. Added Cleaning state and clean-expiry transition for Q3 procedure update."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={submitting}
            autoFocus
          />
        </label>

        <ESignatureField value={eSignatureToken} onChange={setESignatureToken} disabled={submitting} />

        {serverError && <div className="lf-publish__error">{serverError}</div>}

        <div className="lf-publish__actions">
          <button className="lf-btn lf-btn--ghost" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>
          <button
            className="lf-btn lf-btn--primary"
            type="button"
            onClick={submit}
            disabled={submitting || !reason.trim() || !eSignatureToken}
          >
            {submitting ? 'Publishing…' : 'Publish'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Stub e-signature field — REPLACE WITH YOUR REAL COMPONENT.
// For the demo, any token of length ≥ 4 is accepted by the mock API.
function ESignatureField({ value, onChange, disabled }) {
  return (
    <div className="lf-esig">
      <div className="lf-esig__head">
        <span className="lf-esig__lock" aria-hidden>🔒</span>
        <span>
          <strong>E-signature</strong>
          <small>21 CFR Part 11 §11.50, §11.70</small>
        </span>
      </div>
      <input
        className="lf-input"
        type="password"
        placeholder="Re-enter your password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        autoComplete="current-password"
      />
      <small className="lf-esig__hint">Your identity will be re-verified before the action is recorded.</small>
    </div>
  );
}
