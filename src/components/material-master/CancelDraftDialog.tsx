'use client';

import * as React from 'react';
import Button from './Button';
import Icon from './Icon';
import ReasonForChange, { isReasonValid } from './ReasonForChange';
import ESignatureModal from './ESignatureModal';

export default function CancelDraftDialog({
  open,
  onClose,
  onConfirm,
  draftVersionNumber,
  effectiveVersionNumber,
  pending,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    reason: string;
    signatureMeaning: string;
    eSignatureId: string;
  }) => void;
  draftVersionNumber: string;
  effectiveVersionNumber?: string;
  pending?: boolean;
}) {
  const [reason, setReason] = React.useState('');
  const [signOpen, setSignOpen] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setReason('');
      setSignOpen(false);
    }
  }, [open]);

  if (!open) return null;
  const reasonOk = isReasonValid(reason);

  return (
    <div className="bo-modal-scrim" onClick={onClose}>
      <div
        className="bo-modal bo-modal--danger"
        style={{ maxWidth: 520 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bo-modal__header">
          <h3 className="bo-modal__title bo-modal__title--danger">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Icon name="warning" size={16} />
              Cancel Draft {draftVersionNumber}?
            </span>
          </h3>
        </div>
        <div className="bo-modal__body">
          <p>
            Cancelling will mark <strong>{draftVersionNumber}</strong> as discarded. The version
            row is preserved for audit but cannot be restored. Cancelled version numbers are not
            reused.
          </p>
          {effectiveVersionNumber && (
            <p>
              Material will continue to use <strong>{effectiveVersionNumber}</strong> (Effective)
              for new lots. Active override flags on this Draft will be deactivated.
            </p>
          )}
          <div style={{ marginTop: 14 }}>
            <ReasonForChange
              value={reason}
              onChange={setReason}
              label="Reason for cancellation"
            />
          </div>
        </div>
        <div className="bo-modal__footer">
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Keep Draft
          </Button>
          <Button
            variant="danger"
            onClick={() => setSignOpen(true)}
            disabled={!reasonOk || pending}
          >
            {pending ? 'Cancelling…' : 'Cancel Draft'}
          </Button>
        </div>
      </div>
      <ESignatureModal
        open={signOpen}
        onClose={() => setSignOpen(false)}
        onConfirm={({ signatureMeaning, eSignatureId }) => {
          setSignOpen(false);
          onConfirm({ reason: reason.trim(), signatureMeaning, eSignatureId });
        }}
        actionVerb="cancel draft"
        actionDescription={
          <span>
            <strong>{draftVersionNumber}</strong> · {reason.slice(0, 80)}
            {reason.length > 80 ? '…' : ''}
          </span>
        }
        defaultMeaning={`Cancelling draft ${draftVersionNumber} per: ${reason.slice(0, 100)}`}
        pending={pending}
      />
    </div>
  );
}
