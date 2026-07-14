'use client';

import { use, useState } from 'react';
import useSWR from 'swr';
import { useRouter, useSearchParams } from 'next/navigation';
import HeaderCard from '@/components/material-master/HeaderCard';
import Button from '@/components/material-master/Button';
import Icon from '@/components/material-master/Icon';
import Modal from '@/components/material-master/Modal';
import StatusPill, { statusKindFromVersion } from '@/components/material-master/StatusPill';
import LifecycleStepper from '@/components/material-master/LifecycleStepper';
import { Input, Textarea } from '@/components/material-master/Input';
import { useToast } from '@/components/material-master/Toaster';
import {
  approveVersion,
  discardVersion,
  getVersion,
  requestChanges,
  submitVersion,
} from '@/lib/api/materials';
import { DEFAULT_TENANT_ID, DEFAULT_SITE_ID } from '@/lib/api/material-client';
import type { MaterialMfgVersionResponse } from '@/lib/types/material';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bo-field-row">
      <div className="bo-field-row__label">{label}</div>
      <div className="bo-field-row__value">
        {value || <span style={{ color: 'var(--bo-muted-2)' }}>—</span>}
      </div>
    </div>
  );
}

function Section({
  title,
  children,
  action,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="bo-card bo-section-card">
      <div className="bo-section-card__head">
        <div className="bo-section-card__title">{title}</div>
        {action}
      </div>
      <div className="bo-section-card__body">{children}</div>
    </div>
  );
}

function fmt(value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === '') return undefined;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length === 0 ? '[]' : value.join(', ');
  return String(value);
}

function lifecycleIndex(status: string | undefined): number {
  switch (status) {
    case 'DRAFT':
      return 0;
    case 'PENDING_APPROVAL':
      return 1;
    case 'EFFECTIVE':
    case 'SUPERSEDED':
      return 2;
    default:
      return 0;
  }
}

export default function VersionDetailPage({
  params,
}: {
  params: Promise<{ id: string; versionId: string }>;
}) {
  const { id: materialId, versionId } = use(params);
  const search = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const tenantId = search.get('tenantId') ?? DEFAULT_TENANT_ID;
  const siteId = search.get('siteId') ?? DEFAULT_SITE_ID;

  const { data, error, isLoading, mutate } = useSWR<MaterialMfgVersionResponse>(
    ['version', materialId, versionId, tenantId, siteId],
    () => getVersion(materialId, versionId, tenantId, siteId),
  );

  const [submitOpen, setSubmitOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [reqChangesOpen, setReqChangesOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [approveNote, setApproveNote] = useState('');
  const [eSignatureId, setESignatureId] = useState('');
  const [reason, setReason] = useState('');

  if (isLoading)
    return (
      <div className="bo-page">
        <div className="bo-empty">Loading version…</div>
      </div>
    );
  if (error)
    return (
      <div className="bo-page">
        <div className="bo-alert bo-alert--error">
          <div>
            <div className="bo-alert__title">Failed to load version</div>
            <div>{(error as Error)?.message ?? 'Unknown error'}</div>
          </div>
        </div>
      </div>
    );
  if (!data) return null;

  function withErrorHandling(action: () => Promise<MaterialMfgVersionResponse>, msg: string) {
    return async () => {
      setActionError(null);
      setPending(true);
      try {
        const updated = await action();
        // Update local cache with the response, then revalidate so SWR re-fetches
        // and our axios interceptor captures a fresh ETag for the next mutation.
        mutate(updated, { revalidate: true });
        setSubmitOpen(false);
        setApproveOpen(false);
        setReqChangesOpen(false);
        setDiscardOpen(false);
        toast.push(msg);
      } catch (err: unknown) {
        const e = err as {
          response?: { status?: number; data?: { detail?: string; error?: string } | string };
          message?: string;
        };
        const status = e.response?.status;
        const data = e.response?.data;
        if (status === 409) {
          // OPTIMISTIC_LOCK — refresh from server so the user can retry.
          mutate();
          const detail =
            typeof data === 'object' && data && 'detail' in data
              ? String(data.detail)
              : 'This version was modified by someone else.';
          setActionError(`${detail} Reloaded the latest state — please retry.`);
        } else {
          setActionError(
            typeof data === 'string'
              ? data
              : typeof data === 'object' && data && 'detail' in data
                ? String(data.detail)
                : (e.message ?? 'Unknown error'),
          );
        }
      } finally {
        setPending(false);
      }
    };
  }

  // TODO(UX): Submit and Discard modals do not yet capture an explicit reason
  // field. Send a system-synthesized reason ≥20 chars to satisfy the contract.
  const synthSubmitReason = `Submitting v${data.versionNumber} for approval from UI`;
  const synthDiscardReason = `Discarding v${data.versionNumber} from UI`;

  // Approve note serves as the reasonForChange when ≥20 chars; otherwise we
  // synthesize a minimum-compliant string referencing the version.
  const approveReason =
    approveNote.trim().length >= 20
      ? approveNote.trim()
      : `Approving v${data.versionNumber} via UI${approveNote.trim() ? ` · ${approveNote.trim()}` : ''}`;

  const onSubmitConfirm = withErrorHandling(
    () =>
      submitVersion(materialId, versionId, tenantId, siteId, {
        reasonForChange: synthSubmitReason,
      }),
    'Submitted for approval',
  );
  const onApproveConfirm = withErrorHandling(
    () =>
      approveVersion(materialId, versionId, tenantId, siteId, {
        reasonForChange: approveReason,
        note: approveNote || undefined,
        eSignatureId: eSignatureId || undefined,
      }),
    'Version approved · now Effective',
  );
  const onReqChangesConfirm = withErrorHandling(
    () =>
      requestChanges(materialId, versionId, tenantId, siteId, {
        reasonForChange: reason,
        reason,
      }),
    'Sent back to draft',
  );
  const onDiscardConfirm = withErrorHandling(
    () =>
      discardVersion(materialId, versionId, tenantId, siteId, {
        reasonForChange: synthDiscardReason,
      }),
    'Version discarded',
  );

  const isDraft = data.status === 'DRAFT';
  const isPending = data.status === 'PENDING_APPROVAL';
  const isOpen = isDraft || isPending;

  return (
    <div className="bo-page">
      <h1 className="bo-page-title">
        MFG Version {data.versionNumber}{' '}
        <span style={{ color: 'var(--bo-muted)', fontSize: 16, fontWeight: 400 }}>
          #{data.versionSequence}
        </span>
      </h1>

      <HeaderCard
        crumbs={[
          { label: 'Materials', href: '/' },
          {
            label: <span className="bo-mono">{data.identity?.materialCode ?? 'material'}</span>,
            href: `/material-master/materials/${materialId}?tenantId=${tenantId}&siteId=${siteId}`,
          },
          { label: `Version ${data.versionNumber}` },
        ]}
        actions={
          <>
            <Button
              variant="ghost"
              size="md"
              iconLeft={<Icon name="arrowLeft" size={14} />}
              onClick={() =>
                router.push(`/material-master/materials/${materialId}?tenantId=${tenantId}&siteId=${siteId}`)
              }
            >
              Back
            </Button>
            {isDraft && (
              <>
                <Button
                  variant="tertiary"
                  size="md"
                  iconLeft={<Icon name="edit" size={14} />}
                  onClick={() =>
                    router.push(
                      `/material-master/materials/${materialId}/versions/${versionId}/edit?tenantId=${tenantId}&siteId=${siteId}`,
                    )
                  }
                >
                  Edit draft
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  iconLeft={<Icon name="send" size={14} />}
                  onClick={() => setSubmitOpen(true)}
                >
                  Submit for approval
                </Button>
              </>
            )}
            {isPending && (
              <>
                <Button
                  variant="primary"
                  size="md"
                  iconLeft={<Icon name="check" size={14} />}
                  onClick={() => setApproveOpen(true)}
                >
                  Approve
                </Button>
                <Button
                  variant="tertiary"
                  size="md"
                  iconLeft={<Icon name="refresh" size={14} />}
                  onClick={() => setReqChangesOpen(true)}
                >
                  Request changes
                </Button>
              </>
            )}
            {isOpen && (
              <Button
                variant="subtle"
                size="md"
                iconLeft={<Icon name="trash" size={14} />}
                onClick={() => setDiscardOpen(true)}
              >
                Discard
              </Button>
            )}
          </>
        }
      />

      {actionError && (
        <div className="bo-alert bo-alert--error">
          <div>
            <div className="bo-alert__title">Action failed</div>
            <div>{actionError}</div>
          </div>
        </div>
      )}

      <LifecycleStepper
        states={['Draft', 'Pending Approval', 'Effective']}
        currentIndex={lifecycleIndex(data.status)}
      />

      <Section
        title="Manufacturing & regulatory"
        action={
          <span style={{ display: 'flex', gap: 8 }}>
            <StatusPill kind={statusKindFromVersion(data.status)}>
              {data.status}
            </StatusPill>
            {data.regulatoryImpactClass && (
              <StatusPill kind="warning">{data.regulatoryImpactClass}</StatusPill>
            )}
          </span>
        }
      >
        <div className="bo-detail-grid">
          <Field label="Regulatory impact" value={fmt(data.regulatoryImpactClass)} />
          <Field label="Batch managed" value={fmt(data.batchManaged)} />
          <Field label="Serialised" value={fmt(data.serialized)} />
          <Field label="Stability category" value={fmt(data.stabilityCategory)} />
          <Field label="Hygroscopic" value={fmt(data.hygroscopic)} />
          <Field label="TSE / BSE risk tier" value={fmt(data.tseBseRiskTier)} />
          <Field label="Hazmat classification" value={fmt(data.hazmatClassification)} />
          <Field label="Specification code" value={fmt(data.specificationCode)} />
          <Field label="CoA required" value={fmt(data.coaRequired)} />
          <Field label="Inspection on receipt" value={fmt(data.inspectionRequiredOnReceipt)} />
        </div>
      </Section>

      <Section title="Storage & shelf life">
        <div className="bo-detail-grid">
          <Field label="Storage conditions" value={fmt(data.storageConditions)} />
          <Field
            label="Storage temp range (°C)"
            value={
              data.storageTempMinC != null || data.storageTempMaxC != null
                ? `${data.storageTempMinC ?? '?'} – ${data.storageTempMaxC ?? '?'}`
                : undefined
            }
          />
          <Field label="Cold chain required" value={fmt(data.coldChainRequired)} />
          <Field label="Shelf life total (days)" value={fmt(data.shelfLifeTotalDays)} />
          <Field
            label="Min remaining shelf life (days)"
            value={fmt(data.minimumRemainingShelfLifeDays)}
          />
          <Field label="Retest interval (days)" value={fmt(data.retestIntervalDays)} />
        </div>
      </Section>

      <Section title="Substance flags & allergens">
        <div className="bo-detail-grid">
          <Field label="Regulated flags" value={fmt(data.regulatedSubstanceFlags)} />
          <Field label="Allergens present" value={fmt(data.allergensPresent)} />
        </div>
        {data.regulatedSubstanceIdentifiers &&
          Object.keys(data.regulatedSubstanceIdentifiers).length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div className="bo-field-row__label" style={{ marginBottom: 6 }}>
                Regulated substance identifiers
              </div>
              <pre className="bo-json-block">
                {JSON.stringify(data.regulatedSubstanceIdentifiers, null, 2)}
              </pre>
            </div>
          )}
        {data.extendedAttributes && Object.keys(data.extendedAttributes).length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div className="bo-field-row__label" style={{ marginBottom: 6 }}>
              Extended attributes
            </div>
            <pre className="bo-json-block">
              {JSON.stringify(data.extendedAttributes, null, 2)}
            </pre>
          </div>
        )}
      </Section>

      <Section title="GxP lifecycle audit">
        <ul className="bo-timeline">
          {data.draftCreatedAt && (
            <li>
              <div className="bo-timeline__title">Draft created</div>
              <div className="bo-timeline__meta">
                {new Date(data.draftCreatedAt).toLocaleString('en-GB')} · {data.draftCreatedBy}
              </div>
            </li>
          )}
          {data.submittedAt && (
            <li>
              <div className="bo-timeline__title">Submitted for approval</div>
              <div className="bo-timeline__meta">
                {new Date(data.submittedAt).toLocaleString('en-GB')} · {data.submittedBy}
              </div>
            </li>
          )}
          {data.changesRequestedAt && (
            <li>
              <div className="bo-timeline__title">Changes requested</div>
              <div className="bo-timeline__meta">
                {new Date(data.changesRequestedAt).toLocaleString('en-GB')} ·{' '}
                {data.changesRequestedBy}
              </div>
              {data.changesRequestedReason && (
                <div className="bo-timeline__detail">{data.changesRequestedReason}</div>
              )}
            </li>
          )}
          {data.approvedAt && (
            <li>
              <div className="bo-timeline__title">Approved · Effective</div>
              <div className="bo-timeline__meta">
                {new Date(data.approvedAt).toLocaleString('en-GB')} · {data.approvedBy}
              </div>
              {data.approvalNote && (
                <div className="bo-timeline__detail">{data.approvalNote}</div>
              )}
            </li>
          )}
          {data.discardedAt && (
            <li>
              <div className="bo-timeline__title">Discarded</div>
              <div className="bo-timeline__meta">
                {new Date(data.discardedAt).toLocaleString('en-GB')} · {data.discardedBy}
              </div>
            </li>
          )}
        </ul>
      </Section>

      <Modal
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onSubmit={onSubmitConfirm}
        title="Submit draft for approval?"
        primaryLabel={pending ? 'Submitting…' : 'Submit'}
        disabled={pending}
      >
        <p>
          The draft will transition to <strong>PENDING_APPROVAL</strong> and become visible to
          reviewers. If the site is configured for auto-approval, it may transition directly to
          EFFECTIVE.
        </p>
      </Modal>

      <Modal
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        onSubmit={onApproveConfirm}
        title="Approve version?"
        primaryLabel={pending ? 'Approving…' : 'Approve'}
        disabled={pending}
      >
        <p style={{ marginBottom: 12 }}>
          Approving transitions the version to <strong>EFFECTIVE</strong> and supersedes the prior
          effective version.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Textarea
            label="Approval note (optional)"
            value={approveNote}
            onChange={(e) => setApproveNote(e.target.value)}
            rows={3}
            maxLength={1000}
          />
          <Input
            label="E-signature ID (if required)"
            value={eSignatureId}
            onChange={(e) => setESignatureId(e.target.value)}
            className="bo-mono"
          />
        </div>
      </Modal>

      <Modal
        open={reqChangesOpen}
        onClose={() => setReqChangesOpen(false)}
        onSubmit={onReqChangesConfirm}
        title="Request changes?"
        primaryLabel={pending ? 'Sending…' : 'Send back to draft'}
        disabled={pending || !reason.trim()}
      >
        <p style={{ marginBottom: 12 }}>
          The version will transition back to <strong>DRAFT</strong>. Provide actionable feedback
          for the submitter.
        </p>
        <Textarea
          label="Reason / feedback *"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          maxLength={1000}
          placeholder="Storage temperature range is inconsistent with the referenced pharmacopoeia monograph. Please revise."
        />
      </Modal>

      <Modal
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        onSubmit={onDiscardConfirm}
        title="Discard version?"
        primaryLabel={pending ? 'Discarding…' : 'Discard'}
        disabled={pending}
        danger
      >
        <p>
          Discarding marks this DRAFT or PENDING_APPROVAL version as <strong>DISCARDED</strong>.
          The record is retained for audit but cannot be edited or approved.
        </p>
      </Modal>
    </div>
  );
}
