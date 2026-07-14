// =============================================================================
// RestoreVersionDialog — Story #1F AC5
// Confirmation prompt that loads a historical version into the editor as a new
// draft. Requires a reason for change (CFR 21 Part 11).
// =============================================================================
import React, { useState } from 'react';
import type { LifecycleTemplateVersion } from '../types';
import { formatVersion } from './formatters';
import './RestoreVersionDialog.scss';

export interface RestoreVersionDialogProps {
  version: LifecycleTemplateVersion;
  currentVersionNumber: number;
  onCancel: () => void;
  onConfirm: (v: LifecycleTemplateVersion, reasonForChange: string) => void | Promise<void>;
}

export default function RestoreVersionDialog({
  version,
  currentVersionNumber,
  onCancel,
  onConfirm,
}: RestoreVersionDialogProps): React.ReactElement {
  const [reason, setReason] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const canSubmit = reason.trim().length > 0 && !submitting;

  const submit = async (): Promise<void> => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onConfirm(version, reason.trim());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="vh-modal-backdrop"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="vh-restore-title"
    >
      <div className="vh-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="vh-modal__title" id="vh-restore-title">
          Restore v{formatVersion(version.version_number)} as a new draft?
        </h3>
        <p className="vh-modal__body">
          This loads <code>{version.version_id}</code> into the editor as a new draft
          based on v{formatVersion(version.version_number)}. Publishing it will create
          v{formatVersion(currentVersionNumber + 1)}.
        </p>
        <div className="vh-modal__warn">
          The currently-published version (v{currentVersionNumber}) stays live until you
          publish the restored draft. Equipment instances in flight will not be affected.
        </div>
        <label className="vh-modal__label">
          Reason for restore (required)
          <input
            className="lf-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Reverting CAPA-2026-0214 per QA finding…"
            autoFocus
          />
        </label>
        <div className="vh-modal__actions">
          <button
            type="button"
            className="lf-btn lf-btn--ghost"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="lf-btn lf-btn--primary"
            disabled={!canSubmit}
            onClick={submit}
          >
            {submitting ? 'Restoring…' : 'Restore as draft'}
          </button>
        </div>
      </div>
    </div>
  );
}
