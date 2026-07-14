'use client';

import * as React from 'react';
import Button from './Button';
import { Checkbox } from './Input';
import ReasonForChange, { isReasonValid } from './ReasonForChange';
import ESignatureModal from './ESignatureModal';

export default function NewVersionDialog({
  open,
  onClose,
  onConfirm,
  effectiveVersionNumber,
  nextVersionLabel,
  pending,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    reason: string;
    carryForwardOverrides: boolean;
    signatureMeaning: string;
    eSignatureId: string;
  }) => void;
  effectiveVersionNumber: string;
  nextVersionLabel?: string;
  pending?: boolean;
}) {
  const [reason, setReason] = React.useState('');
  const [carry, setCarry] = React.useState(false);
  const [signOpen, setSignOpen] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setReason('');
      setCarry(false);
      setSignOpen(false);
    }
  }, [open]);

  if (!open) return null;
  const reasonOk = isReasonValid(reason);
  const next = nextVersionLabel ?? 'next version';

  return (
    <div className="bo-modal-scrim" onClick={onClose}>
      <div
        className="bo-modal"
        style={{ maxWidth: 540 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bo-modal__header">
          <h3 className="bo-modal__title">
            Create new version from {effectiveVersionNumber}
          </h3>
          <div className="bo-modal__sub">
            A new Draft will be created as a full copy of {effectiveVersionNumber}'s properties.
          </div>
        </div>
        <div className="bo-modal__body">
          <p>
            You can edit the Draft via the property editor before promoting it to Effective.{' '}
            {effectiveVersionNumber} will remain Effective until {next} is approved.
          </p>
          <div style={{ marginTop: 14 }}>
            <ReasonForChange value={reason} onChange={setReason} />
          </div>
          <div style={{ marginTop: 14 }}>
            <Checkbox
              label={`Carry forward override flags from ${effectiveVersionNumber}?`}
              desc="If checked, fields you've overridden from ERP will continue to be overridden in the new Draft. Default: start fresh; let ERP populate values until you re-override."
              checked={carry}
              onChange={setCarry}
            />
          </div>
        </div>
        <div className="bo-modal__footer">
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => setSignOpen(true)}
            disabled={!reasonOk || pending}
          >
            {pending ? 'Creating…' : `Create ${next} Draft`}
          </Button>
        </div>
      </div>
      <ESignatureModal
        open={signOpen}
        onClose={() => setSignOpen(false)}
        onConfirm={({ signatureMeaning, eSignatureId }) => {
          setSignOpen(false);
          onConfirm({
            reason: reason.trim(),
            carryForwardOverrides: carry,
            signatureMeaning,
            eSignatureId,
          });
        }}
        actionVerb="create new version"
        actionDescription={
          <span>
            From <strong>{effectiveVersionNumber}</strong> · {reason.slice(0, 80)}
            {reason.length > 80 ? '…' : ''}
          </span>
        }
        defaultMeaning={`Creating new version from ${effectiveVersionNumber} per: ${reason.slice(
          0,
          100,
        )}`}
        pending={pending}
      />
    </div>
  );
}
