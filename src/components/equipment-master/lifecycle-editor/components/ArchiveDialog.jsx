// =============================================================================
// ArchiveDialog — Story #1D. Archive (with friction step) or Reactivate.
// =============================================================================
import React, { useEffect, useState } from 'react';
import './ArchiveDialog.scss';

export default function ArchiveDialog({ open, mode, equipmentClass, currentVersionNumber, onCancel, onSubmit }) {
  // mode: 'archive' | 'reactivate'
  const [acknowledged, setAcknowledged] = useState(false);
  const [reason, setReason] = useState('');
  const [eSignatureToken, setESignatureToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (open) {
      setAcknowledged(mode === 'reactivate'); // reactivate skips friction (Story #1D AC5)
      setReason(''); setESignatureToken(''); setSubmitting(false); setServerError('');
    }
  }, [open, mode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape' && !submitting) onCancel?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const isArchive = mode === 'archive';
  const submit = async () => {
    setServerError(''); setSubmitting(true);
    try { await onSubmit({ reasonForChange: reason, eSignatureToken }); }
    catch (e) { setServerError(e?.message || `${isArchive ? 'Archive' : 'Reactivate'} failed.`); setSubmitting(false); }
  };

  const className = typeof equipmentClass === 'string' ? equipmentClass : (equipmentClass?.name || equipmentClass?.id || 'this equipment class');
  const versionLabel = currentVersionNumber != null
    ? `v${String(currentVersionNumber).includes('.') ? currentVersionNumber : currentVersionNumber + '.0'}`
    : 'the latest published version';

  return (
    <div className="lf-modal-backdrop" onClick={(e) => !submitting && e.target === e.currentTarget && onCancel?.()}>
      <div className={`lf-archive lf-archive--${mode}`} role="dialog" aria-modal="true">
        <h3 className="lf-archive__title">
          {isArchive ? 'Archive lifecycle template' : 'Reactivate lifecycle template'}
        </h3>

        {isArchive ? (
          <>
            <div className="lf-archive__warn">
              <p>
                Archiving this template <strong>prevents NEW instances</strong> of <code>{className}</code> from being created with a lifecycle.
              </p>
              {/* <p>
                Existing instances of <code>{className}</code> continue to operate under <strong>{versionLabel}</strong> — their states, transitions, and property values are preserved and remain functional.
              </p> */}
              <p>Archival does NOT:</p>
              <ul>
                <li>delete the template,</li>
                <li>transition existing instances out of their current states,</li>
                <li>or remove property values.</li>
              </ul>
              <p>
                To stop existing instances from operating under this template, take them out of service individually. To restore template availability for new instances, reactivate the template.
              </p>
            </div>

            <label className="lf-archive__ack">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
              />
              <span>I understand archival does not affect existing equipment instances.</span>
            </label>
          </>
        ) : (
          <p className="lf-archive__intro">
            Reactivating restores the template's availability so new instances of <code>{className}</code> can be created again. Existing instances are not affected.
          </p>
        )}

        <fieldset className="lf-archive__fields" disabled={!acknowledged || submitting}>
          <label className="lf-label">
            Reason for change <span style={{ color: 'var(--lf-error)' }}>*</span>
            <textarea
              className="lf-textarea"
              rows={3}
              placeholder={isArchive ? 'e.g. Equipment class is being retired Q3 2026.' : 'e.g. Re-introducing class for new line.'}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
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
              value={eSignatureToken}
              onChange={(e) => setESignatureToken(e.target.value)}
              autoComplete="current-password"
            />
          </div>
        </fieldset>

        {serverError && <div className="lf-publish__error">{serverError}</div>}

        <div className="lf-publish__actions">
          <button className="lf-btn lf-btn--ghost" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>
          <button
            className={`lf-btn ${isArchive ? 'lf-btn--danger-ghost' : 'lf-btn--primary'}`}
            type="button"
            onClick={submit}
            disabled={submitting || !acknowledged || !reason.trim() || !eSignatureToken}
          >
            {submitting ? 'Submitting…' : isArchive ? 'Archive template' : 'Reactivate template'}
          </button>
        </div>
      </div>
    </div>
  );
}
