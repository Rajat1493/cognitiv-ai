'use client';

import * as React from 'react';
import Button from './Button';
import Icon from './Icon';
import { Input } from './Input';

/**
 * GxP e-signature modal per Material Master UI spec §1.1.
 *
 * NOTE: this is a UI-only shell. The current backend has no
 * /signing-accounts or password-reauth endpoint — the only e-sig hook
 * is the optional `eSignatureId` body field on /approve. When the
 * platform signing service ships, wire this modal to the real auth
 * endpoint and pass the returned signature id back to the caller.
 */
export default function ESignatureModal({
  open,
  onClose,
  onConfirm,
  actionVerb,
  actionDescription,
  defaultMeaning,
  username = 'SYSTEM',
  requiresMfa = false,
  pending,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (payload: { signatureMeaning: string; eSignatureId: string }) => void;
  actionVerb: string;
  actionDescription?: React.ReactNode;
  defaultMeaning?: string;
  username?: string;
  requiresMfa?: boolean;
  pending?: boolean;
}) {
  const [password, setPassword] = React.useState('');
  const [meaning, setMeaning] = React.useState(defaultMeaning ?? '');
  const [mfa, setMfa] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setMeaning(defaultMeaning ?? '');
      setPassword('');
      setMfa('');
      setError(null);
    }
  }, [open, defaultMeaning]);

  if (!open) return null;

  const meaningOk = meaning.trim().length >= 10;
  const passwordOk = password.length > 0;
  const mfaOk = !requiresMfa || mfa.trim().length >= 4;
  const canSubmit = meaningOk && passwordOk && mfaOk && !pending;

  const handleSubmit = () => {
    if (!canSubmit) return;
    setError(null);
    // Backend gap: no real reauth call. Generate a synthetic id so audit
    // trail can carry an opaque token until signing service ships.
    const synthetic =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `local-${Date.now()}`;
    onConfirm({ signatureMeaning: meaning.trim(), eSignatureId: synthetic });
  };

  return (
    <div className="bo-modal-scrim" onClick={onClose}>
      <div
        className="bo-modal"
        style={{ maxWidth: 480 }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <div className="bo-modal__header">
          <h3 className="bo-modal__title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Icon name="lock" size={16} />
              Sign to {actionVerb}
            </span>
          </h3>
          {actionDescription && <div className="bo-modal__sub">{actionDescription}</div>}
        </div>
        <div className="bo-modal__body">
          {error && (
            <div className="bo-alert bo-alert--error">
              <div>
                <div className="bo-alert__title">Signing failed</div>
                <div>{error}</div>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Input label="Username" value={username} readOnly className="bo-mono" />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              autoComplete="current-password"
            />
            {requiresMfa && (
              <Input
                label="MFA code"
                value={mfa}
                onChange={(e) => setMfa(e.target.value)}
                inputMode="numeric"
                className="bo-mono"
                maxLength={8}
              />
            )}
            <div>
              <label className="bo-label" style={{ fontSize: 11 }}>
                Signature meaning <span style={{ color: 'var(--bo-danger)' }}>*</span>
              </label>
              <textarea
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
                rows={2}
                className="bo-input"
                style={{ resize: 'vertical', minHeight: 56, marginTop: 6 }}
              />
              <div
                style={{
                  fontSize: 11,
                  color: meaningOk ? 'var(--bo-muted)' : 'var(--bo-danger)',
                  marginTop: 4,
                }}
              >
                Minimum 10 characters · {meaning.trim().length}
              </div>
            </div>
            <div className="bo-alert bo-alert--info" style={{ fontSize: 12, padding: 10 }}>
              <Icon name="alert" size={14} />
              <div>
                Backend signing service is not yet wired. This signature is captured
                client-side and stored as an opaque token; password is not validated.
              </div>
            </div>
          </div>
        </div>
        <div className="bo-modal__footer">
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={!canSubmit}>
            {pending ? 'Signing…' : `Sign and ${actionVerb}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
