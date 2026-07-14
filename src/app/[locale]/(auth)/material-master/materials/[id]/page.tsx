'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { use, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import HeaderCard from '@/components/material-master/HeaderCard';
import Button from '@/components/material-master/Button';
import Icon from '@/components/material-master/Icon';
import Modal from '@/components/material-master/Modal';
import StatusPill, { statusKindFromVersion } from '@/components/material-master/StatusPill';
import LifecycleStepper from '@/components/material-master/LifecycleStepper';
import Tabs from '@/components/material-master/Tabs';
import { SourceTypeBadge, DomainFlagBadges } from '@/components/material-master/Badges';
import { EffectiveBanner, DraftBanner, ReadOnlyBanner } from '@/components/material-master/LifecycleBanner';
import NewVersionDialog from '@/components/material-master/NewVersionDialog';
import CancelDraftDialog from '@/components/material-master/CancelDraftDialog';
import OptimisticLockBanner from '@/components/material-master/OptimisticLockBanner';
import ReasonForChange, { isReasonValid } from '@/components/material-master/ReasonForChange';
import ESignatureModal from '@/components/material-master/ESignatureModal';
import { Input, Select, Textarea } from '@/components/material-master/Input';
import { useToast } from '@/components/material-master/Toaster';
import {
  archiveMaterial,
  createDraft,
  discardVersion,
  getMaterialById,
  listVersions,
  unarchiveMaterial,
  updateMaterialIdentity,
} from '@/lib/api/materials';
import { DEFAULT_TENANT_ID, DEFAULT_SITE_ID } from '@/lib/api/material-client';
import {
  MATERIAL_TYPES,
  ORIGIN_CATEGORIES,
  PHYSICAL_STATES,
  type MaterialDetailResponse,
  type MaterialMfgVersionResponse,
  type PagedResponse,
  type UpdateMaterialIdentityRequest,
  type VersionStatus,
} from '@/lib/types/material';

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

// Format a value for read-only display: undefined / null / '' → undefined so
// <Field> renders an em-dash; booleans → Yes/No; arrays → comma-separated;
// everything else → string.
function fmt(value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === '') return undefined;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length === 0 ? '[]' : value.join(', ');
  return String(value);
}

function Section({
  title,
  action,
  children,
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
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

function deriveLifecycleIndex(
  hasDraft: boolean,
  hasEffective: boolean,
  hasPending: boolean,
): number {
  if (hasEffective && !hasPending && !hasDraft) return 2;
  if (hasPending) return 1;
  if (hasDraft) return 0;
  if (hasEffective) return 2;
  return 0;
}

export default function MaterialDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const search = useSearchParams();
  const toast = useToast();
  const tenantId = search.get('tenantId') ?? DEFAULT_TENANT_ID;
  const siteId = search.get('siteId') ?? DEFAULT_SITE_ID;

  const { data, error, isLoading, mutate } = useSWR<MaterialDetailResponse>(
    ['material', id, tenantId, siteId],
    () => getMaterialById(id, tenantId, siteId),
  );
  const versions = useSWR<PagedResponse<MaterialMfgVersionResponse>>(
    ['versions', id, tenantId, siteId],
    () => listVersions(id, tenantId, siteId, 0, 100),
  );

  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [unarchiveOpen, setUnarchiveOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [cancelDraftOpen, setCancelDraftOpen] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [conflictError, setConflictError] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'versions' | 'audit' | 'lots'>(
    'overview',
  );

  const [pickA, setPickA] = useState<string | null>(null);
  const [pickB, setPickB] = useState<string | null>(null);
  const [versionsOpen, setVersionsOpen] = useState(true);

  if (isLoading) {
    return (
      <div className="bo-page">
        <div className="bo-empty">Loading material…</div>
      </div>
    );
  }

  if (error) {
    const e = error as { response?: { status?: number; data?: unknown }; message?: string };
    const status = e.response?.status;
    return (
      <div className="bo-page">
        <div className="bo-alert bo-alert--error">
          <div>
            <div className="bo-alert__title">
              {status === 404 ? 'Material not found' : 'Failed to load material'}
            </div>
            <div>
              {typeof e.response?.data === 'string'
                ? e.response.data
                : (e.message ?? 'Unknown error')}
            </div>
          </div>
        </div>
        <Button as="a" href="/" variant="tertiary" iconLeft={<Icon name="arrowLeft" size={14} />}>
          Back to materials
        </Button>
      </div>
    );
  }

  if (!data) return null;

  const handleAction = async (
    fn: () => Promise<MaterialDetailResponse | MaterialMfgVersionResponse>,
    successMsg: string,
    closer: () => void,
  ) => {
    setActionError(null);
    setActionPending(true);
    try {
      const updated = await fn();
      // detail returns full material; version actions don't — refetch in both
      // cases so SWR + the axios ETag cache see the latest server state.
      if ('materialCode' in updated) {
        mutate(updated as MaterialDetailResponse, { revalidate: true });
      } else {
        mutate();
      }
      versions.mutate();
      toast.push(successMsg);
      closer();
    } catch (err: unknown) {
      const e = err as {
        response?: { status?: number; data?: { detail?: string } | string };
        message?: string;
      };
      const status = e.response?.status;
      const body = e.response?.data;
      if (status === 409) {
        // OPTIMISTIC_LOCK — refresh from server so retry sees latest ETag.
        mutate();
        versions.mutate();
        const detail =
          typeof body === 'object' && body && 'detail' in body
            ? String(body.detail)
            : 'This material was modified by someone else.';
        setActionError(`${detail} Reloaded the latest state — please retry.`);
        closer();
      } else {
        setActionError(
          typeof body === 'string'
            ? body
            : typeof body === 'object' && body && 'detail' in body
              ? String(body.detail)
              : (e.message ?? 'Unknown error'),
        );
      }
    } finally {
      setActionPending(false);
    }
  };

  const onArchive = () =>
    handleAction(
      // TODO(UX): Archive modal does not yet capture an explicit reason field.
      // Send a system-synthesized reason ≥20 chars to satisfy the API contract.
      () =>
        archiveMaterial(id, tenantId, siteId, {
          reasonForChange: `Material archived from UI · ${data.materialCode}`,
        }),
      `"${data.name}" archived`,
      () => setArchiveOpen(false),
    );
  const onUnarchive = () =>
    handleAction(
      // TODO(UX): Unarchive modal does not yet capture an explicit reason field.
      () =>
        unarchiveMaterial(id, tenantId, siteId, {
          reasonForChange: `Material reactivated from UI · ${data.materialCode}`,
        }),
      `"${data.name}" reactivated`,
      () => setUnarchiveOpen(false),
    );
  const onCreateDraft = (payload: {
    reason: string;
    carryForwardOverrides: boolean;
    signatureMeaning: string;
    eSignatureId: string;
  }) =>
    handleAction(
      async () => {
        // `carryForwardOverrides` not yet accepted by the backend (overrides API
        // still pending — see BACKEND_GAPS.md). reasonForChange + eSig are wired.
        const draft = await createDraft(id, tenantId, siteId, {
          reasonForChange: payload.reason,
          eSignatureId: payload.eSignatureId || undefined,
          signatureMeaning: payload.signatureMeaning || undefined,
        });
        router.push(
          `/material-master/materials/${id}/versions/${draft.id}/edit?tenantId=${tenantId}&siteId=${siteId}`,
        );
        return draft;
      },
      'Draft created',
      () => setDraftOpen(false),
    );

  const onCancelDraft = (payload: {
    reason: string;
    signatureMeaning: string;
    eSignatureId: string;
  }) => {
    const draftVer = (versions.data?.content ?? []).find(
      (v) => v.status === 'DRAFT' || v.status === 'PENDING_APPROVAL',
    );
    if (!draftVer) return;
    return handleAction(
      () =>
        discardVersion(id, draftVer.id, tenantId, siteId, {
          reasonForChange: payload.reason,
          eSignatureId: payload.eSignatureId || undefined,
          signatureMeaning: payload.signatureMeaning || undefined,
        }),
      `Draft ${draftVer.versionNumber} cancelled`,
      () => setCancelDraftOpen(false),
    );
  };

  const versionList = versions.data?.content ?? [];
  const eff: MaterialMfgVersionResponse | null = data.effectiveVersion ?? null;

  const findVersion = (vid: string | null) =>
    vid ? versionList.find((v) => v.id === vid) : undefined;
  const pickSlot = (slot: 'A' | 'B', vid: string) => {
    if (slot === 'A') {
      if (pickA === vid) {
        setPickA(null);
        return;
      }
      if (pickB === vid) setPickB(null);
      setPickA(vid);
    } else {
      if (pickB === vid) {
        setPickB(null);
        return;
      }
      if (pickA === vid) setPickA(null);
      setPickB(vid);
    }
  };
  const swapPicks = () => {
    setPickA(pickB);
    setPickB(pickA);
  };
  const clearPicks = () => {
    setPickA(null);
    setPickB(null);
  };
  const compareReady = !!(pickA && pickB && pickA !== pickB);

  const hasPending = versionList.some((v) => v.status === 'PENDING_APPROVAL');
  const lifecycleIdx = deriveLifecycleIndex(data.hasDraft, !!eff, hasPending);
  const openDraft = versionList.find(
    (v) => v.status === 'DRAFT' || v.status === 'PENDING_APPROVAL',
  );
  const draftVersionLabel = openDraft?.versionNumber;
  const supersededVersions = versionList
    .filter((v) => v.status === 'SUPERSEDED')
    .sort((a, b) => (b.versionSequence ?? 0) - (a.versionSequence ?? 0));
  const latestSuperseded = supersededVersions[0];

  // MM-C7 lifecycle restriction: identity corrections are only permitted
  // when the latest workflow status is Draft or Effective. Block in
  // Pending_Approval, Archived (is_active=false), and when no editable
  // version exists. Superseded/Discarded-only is covered by the no-version case.
  let identityEditBlockedReason: string | null = null;
  if (!data.isActive) {
    identityEditBlockedReason =
      'Material is archived. Unarchive before correcting identity.';
  } else if (hasPending) {
    identityEditBlockedReason =
      'Material has a version in approval. Corrections cannot be made until it leaves Pending Approval.';
  } else if (!eff && !data.hasDraft) {
    identityEditBlockedReason =
      'No Draft or Effective version exists. Identity corrections are only permitted in Draft or Effective state.';
  }

  return (
    <div className="bo-page">
      <h1 className="bo-page-title">{data.name}</h1>

      <HeaderCard
        crumbs={[
          { label: 'Materials', href: '/' },
          { label: <span className="bo-mono">{data.materialCode}</span> },
        ]}
        actions={
          <>
            <Button
              variant="ghost"
              size="md"
              iconLeft={<Icon name="edit" size={14} />}
              onClick={() => setEditOpen(true)}
            >
              Edit identity
            </Button>
            {data.isActive ? (
              <Button
                variant="subtle"
                size="md"
                iconLeft={<Icon name="archive" size={14} />}
                onClick={() => setArchiveOpen(true)}
              >
                Archive
              </Button>
            ) : (
              <Button
                variant="subtle"
                size="md"
                iconLeft={<Icon name="refresh" size={14} />}
                onClick={() => setUnarchiveOpen(true)}
              >
                Unarchive
              </Button>
            )}
            <Button
              variant="tertiary"
              size="md"
              iconLeft={<Icon name="plus" size={14} />}
              onClick={() => setDraftOpen(true)}
              disabled={data.hasDraft}
            >
              {data.hasDraft ? 'Draft exists' : 'New draft'}
            </Button>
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

      {conflictError && (
        <OptimisticLockBanner
          resourceLabel="material"
          onReload={() => {
            setConflictError(false);
            mutate();
            versions.mutate();
          }}
          onDismiss={() => setConflictError(false)}
        />
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <SourceTypeBadge sourceSystem={data.sourceSystem} />
        <DomainFlagBadges active={['MFG']} />
        {eff && (
          <StatusPill kind="effective">{eff.versionNumber} Effective</StatusPill>
        )}
        {hasPending && openDraft?.status === 'PENDING_APPROVAL' && (
          <StatusPill kind="pending">{openDraft.versionNumber} Pending Approval</StatusPill>
        )}
        {data.hasDraft && openDraft?.status === 'DRAFT' && draftVersionLabel && (
          <StatusPill kind="draft">{draftVersionLabel} Draft in progress</StatusPill>
        )}
        {latestSuperseded && (
          <StatusPill kind="superseded">
            {latestSuperseded.versionNumber} Superseded
          </StatusPill>
        )}
      </div>

      <LifecycleStepper
        states={['Draft', 'Pending Approval', 'Effective']}
        currentIndex={lifecycleIdx}
      />

      {!data.isActive && (
        <ReadOnlyBanner
          state="Archived"
          message="Identity corrections and version edits are not available. Unarchive to make changes."
        />
      )}
      {data.isActive && eff && !data.hasDraft && (
        <EffectiveBanner
          versionNumber={eff.versionNumber}
          onCreateNewVersion={() => setDraftOpen(true)}
        />
      )}
      {data.isActive && data.hasDraft && openDraft && (
        <DraftBanner
          versionNumber={openDraft.versionNumber}
          lastEditedAt={openDraft.draftCreatedAt ?? openDraft.createdAt}
          lastEditedBy={openDraft.draftCreatedBy ?? openDraft.createdBy}
          onEdit={() =>
            router.push(
              `/material-master/materials/${id}/versions/${openDraft.id}/edit?tenantId=${tenantId}&siteId=${siteId}`,
            )
          }
          onCancel={() => setCancelDraftOpen(true)}
        />
      )}

      <Tabs
        activeId={activeTab}
        onChange={(t) => setActiveTab(t as typeof activeTab)}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'versions', label: 'Versions', count: versionList.length },
          { id: 'audit', label: 'Audit trail' },
          { id: 'lots', label: 'Lots', disabled: true },
        ]}
      />

      {activeTab === 'overview' && (
        <>
      <Section
        title="Identity"
        action={
          <span style={{ display: 'flex', gap: 8 }}>
            <StatusPill kind={data.isActive ? 'success' : 'discarded'}>
              {data.isActive ? 'Active' : 'Archived'}
            </StatusPill>
            {eff && (
              <StatusPill kind="info">Effective {eff.versionNumber}</StatusPill>
            )}
            {data.hasDraft && <StatusPill kind="draft">Open draft</StatusPill>}
          </span>
        }
      >
        <div className="bo-detail-grid">
          <Field label="Material ID" value={<span className="bo-mono">{data.id}</span>} />
          <Field label="Tenant ID" value={<span className="bo-mono">{data.tenantId}</span>} />
          <Field label="Site ID" value={<span className="bo-mono">{data.siteId}</span>} />
          <Field
            label="Material code"
            value={<span className="bo-mono">{data.materialCode}</span>}
          />
          <Field label="Material type" value={data.materialType} />
          <Field label="Base UoM" value={data.baseUom} />
          <Field label="Physical state" value={data.physicalState} />
          <Field label="Origin category" value={data.originCategory} />
          <Field label="Country of origin" value={data.countryOfOrigin} />
          <Field label="Source system" value={data.sourceSystem} />
          <Field label="Source key" value={data.sourceKey} />
        </div>
      </Section>

      {data.identityExtended && Object.keys(data.identityExtended).length > 0 && (
        <Section title="Extended identity attributes">
          <pre className="bo-json-block">
            {JSON.stringify(data.identityExtended, null, 2)}
          </pre>
        </Section>
      )}

      {(() => {
        // Show buckets for whichever MFG version is most relevant on this
        // material. Effective wins; otherwise the open Draft / Pending row;
        // otherwise an empty state. The buckets render the same way for
        // either, so users get consistent property visibility regardless of
        // lifecycle state ("library of materials" expectation).
        const shown = eff ?? openDraft ?? null;
        const shownStatus = shown ? shown.status : null;
        const sectionTitle = !shown
          ? 'MFG version'
          : shownStatus === 'EFFECTIVE'
            ? 'Effective MFG version'
            : shownStatus === 'PENDING_APPROVAL'
              ? 'Pending Approval MFG version'
              : 'Draft MFG version';

        return (
          <>
            <Section
              title={sectionTitle}
              action={
                shown && (
                  <Button
                    as="a"
                    href={`/material-master/materials/${data.id}/versions/${shown.id}?tenantId=${tenantId}&siteId=${siteId}`}
                    variant="ghost"
                    size="sm"
                    iconRight={<Icon name="arrowRight" size={12} />}
                  >
                    Open
                  </Button>
                )
              }
            >
              {shown && shownStatus ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <StatusPill kind={statusKindFromVersion(shownStatus)}>
                    {shownStatus}
                  </StatusPill>
                  <StatusPill kind="info">{shown.versionNumber}</StatusPill>
                  <StatusPill kind="neutral" showIcon={false}>
                    #{shown.versionSequence}
                  </StatusPill>
                  {shown.regulatoryImpactClass && (
                    <StatusPill kind="warning">{shown.regulatoryImpactClass}</StatusPill>
                  )}
                  {shown.approvedAt && (
                    <span className="bo-meta" style={{ alignSelf: 'center' }}>
                      Approved {new Date(shown.approvedAt).toLocaleDateString('en-GB')}
                      {shown.approvedBy ? ` by ${shown.approvedBy}` : ''}
                    </span>
                  )}
                  {!eff && shown.draftCreatedAt && (
                    <span className="bo-meta" style={{ alignSelf: 'center' }}>
                      Draft created{' '}
                      {new Date(shown.draftCreatedAt).toLocaleDateString('en-GB')}
                      {shown.draftCreatedBy ? ` by ${shown.draftCreatedBy}` : ''}
                    </span>
                  )}
                </div>
              ) : (
                <div className="bo-empty" style={{ padding: '24px 16px' }}>
                  <div className="bo-empty__title">No version yet</div>
                  <div className="bo-empty__desc">
                    Create a draft to capture manufacturing &amp; regulatory attributes for
                    this material.
                  </div>
                </div>
              )}
            </Section>

            {shown && (
              <>
                <Section title="Regulatory & quality">
                  <div className="bo-detail-grid">
                    <Field label="Regulatory impact" value={fmt(shown.regulatoryImpactClass)} />
                    <Field label="Specification code" value={fmt(shown.specificationCode)} />
                    <Field label="Batch managed" value={fmt(shown.batchManaged)} />
                    <Field label="Serialised" value={fmt(shown.serialized)} />
                    <Field label="CoA required" value={fmt(shown.coaRequired)} />
                    <Field
                      label="Inspection on receipt"
                      value={fmt(shown.inspectionRequiredOnReceipt)}
                    />
                  </div>
                </Section>

                <Section title="Storage & shelf life">
                  <div className="bo-detail-grid">
                    <Field label="Storage conditions" value={fmt(shown.storageConditions)} />
                    <Field
                      label="Storage temp range (°C)"
                      value={
                        shown.storageTempMinC != null || shown.storageTempMaxC != null
                          ? `${shown.storageTempMinC ?? '?'} – ${shown.storageTempMaxC ?? '?'}`
                          : undefined
                      }
                    />
                    <Field label="Cold chain required" value={fmt(shown.coldChainRequired)} />
                    <Field label="Hygroscopic" value={fmt(shown.hygroscopic)} />
                    <Field label="Stability category" value={fmt(shown.stabilityCategory)} />
                    <Field
                      label="Shelf life total (days)"
                      value={fmt(shown.shelfLifeTotalDays)}
                    />
                    <Field
                      label="Min remaining shelf life (days)"
                      value={fmt(shown.minimumRemainingShelfLifeDays)}
                    />
                    <Field
                      label="Retest interval (days)"
                      value={fmt(shown.retestIntervalDays)}
                    />
                  </div>
                </Section>

                <Section title="Substance flags & allergens">
                  <div className="bo-detail-grid">
                    <Field label="TSE / BSE risk tier" value={fmt(shown.tseBseRiskTier)} />
                    <Field
                      label="Hazmat classification"
                      value={fmt(shown.hazmatClassification)}
                    />
                    <Field
                      label="Regulated substance flags"
                      value={fmt(shown.regulatedSubstanceFlags)}
                    />
                    <Field label="Allergens present" value={fmt(shown.allergensPresent)} />
                  </div>
                  {shown.regulatedSubstanceIdentifiers &&
                    Object.keys(shown.regulatedSubstanceIdentifiers).length > 0 && (
                      <div style={{ marginTop: 16 }}>
                        <div className="bo-field-row__label" style={{ marginBottom: 6 }}>
                          Regulated substance identifiers
                        </div>
                        <pre className="bo-json-block">
                          {JSON.stringify(shown.regulatedSubstanceIdentifiers, null, 2)}
                        </pre>
                      </div>
                    )}
                </Section>

                {shown.extendedAttributes &&
                  Object.keys(shown.extendedAttributes).length > 0 && (
                    <Section title="Extended attributes">
                      <pre className="bo-json-block">
                        {JSON.stringify(shown.extendedAttributes, null, 2)}
                      </pre>
                    </Section>
                  )}
              </>
            )}
          </>
        );
      })()}

        </>
      )}

      {activeTab === 'versions' && (
      <Section
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            All versions
            <span className="bo-count-chip">{versionList.length}</span>
          </span>
        }
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setVersionsOpen((v) => !v)}
            iconRight={
              <Icon name={versionsOpen ? 'chevronUp' : 'chevronDown'} size={12} />
            }
          >
            {versionsOpen ? 'Hide' : 'Show'}
          </Button>
        }
      >
        {!versionsOpen ? (
          <div className="bo-meta" style={{ padding: '4px 0' }}>
            {versionList.length} version{versionList.length === 1 ? '' : 's'} hidden — click Show to expand.
          </div>
        ) : versions.isLoading ? (
          <div className="bo-empty" style={{ padding: '20px 16px' }}>
            Loading versions…
          </div>
        ) : versionList.length > 0 ? (
          <>
            <div className="bo-compare-bar">
              <span className="bo-eyebrow">Compare</span>
              <div className="bo-compare-slot">
                <span className="bo-compare-slot__tag">A</span>
                <span className="bo-mono">
                  {findVersion(pickA)?.versionNumber ?? '—'}
                </span>
              </div>
              <span className="bo-compare-vs">vs</span>
              <div className="bo-compare-slot">
                <span className="bo-compare-slot__tag bo-compare-slot__tag--b">B</span>
                <span className="bo-mono">
                  {findVersion(pickB)?.versionNumber ?? '—'}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={swapPicks}
                disabled={!pickA && !pickB}
              >
                Swap
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearPicks}
                disabled={!pickA && !pickB}
              >
                Clear
              </Button>
              <Button
                as="a"
                href={
                  compareReady
                    ? `/material-master/materials/${id}/versions/compare?tenantId=${tenantId}&siteId=${siteId}&a=${pickA}&b=${pickB}`
                    : '#'
                }
                variant="tertiary"
                size="sm"
                disabled={!compareReady}
                iconLeft={<Icon name="compare" size={12} />}
              >
                Compare versions
              </Button>
            </div>
            <table className="bo-diff-table">
              <thead>
                <tr>
                  <th style={{ width: 92 }}>Pick</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Regulatory</th>
                  <th>Spec code</th>
                  <th>Approved</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {versionList.map((v) => {
                  const isA = pickA === v.id;
                  const isB = pickB === v.id;
                  return (
                    <tr key={v.id} className={isA || isB ? 'is-picked' : ''}>
                      <td>
                        <div className="bo-pick-pair">
                          <button
                            type="button"
                            className={`bo-pick-btn${isA ? ' is-picked is-a' : ''}`}
                            onClick={() => pickSlot('A', v.id)}
                            aria-pressed={isA}
                            aria-label="Pick as version A"
                          >
                            A
                          </button>
                          <button
                            type="button"
                            className={`bo-pick-btn${isB ? ' is-picked is-b' : ''}`}
                            onClick={() => pickSlot('B', v.id)}
                            aria-pressed={isB}
                            aria-label="Pick as version B"
                          >
                            B
                          </button>
                        </div>
                      </td>
                      <td>
                        <strong className="bo-mono">{v.versionNumber}</strong>{' '}
                        <span className="bo-meta">#{v.versionSequence}</span>
                      </td>
                      <td>
                        <StatusPill kind={statusKindFromVersion(v.status)}>
                          {v.status}
                        </StatusPill>
                      </td>
                      <td>{v.regulatoryImpactClass ?? '—'}</td>
                      <td className="bo-mono">{v.specificationCode ?? '—'}</td>
                      <td>
                        {v.approvedAt ? (
                          <>
                            <div>{new Date(v.approvedAt).toLocaleDateString('en-GB')}</div>
                            <div className="bo-meta">{v.approvedBy}</div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {v.createdAt ? (
                          <>
                            <div>{new Date(v.createdAt).toLocaleDateString('en-GB')}</div>
                            <div className="bo-meta">{v.createdBy}</div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <Button
                          as="a"
                          href={`/material-master/materials/${id}/versions/${v.id}?tenantId=${tenantId}&siteId=${siteId}`}
                          variant="ghost"
                          size="sm"
                          iconRight={<Icon name="arrowRight" size={12} />}
                        >
                          Open
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        ) : (
          <div className="bo-empty" style={{ padding: '24px 16px' }}>
            <div className="bo-empty__title">No versions yet</div>
            <div className="bo-empty__desc">
              Create a draft to capture manufacturing & regulatory attributes for this material.
            </div>
          </div>
        )}
      </Section>
      )}

      {activeTab === 'audit' && (
        <Section title="Audit trail">
          <div className="bo-alert bo-alert--info" style={{ marginBottom: 16 }}>
            <Icon name="alert" size={14} />
            <div>
              <div className="bo-alert__title">Audit trail UI shipped in summary form only.</div>
              <div>
                Per-material audit query (filter by user, change source, time range) requires
                a backend <code>/audit_trail</code> endpoint that is not yet exposed. Only the
                summary timestamps below are available today.
              </div>
            </div>
          </div>
          <div className="bo-detail-grid">
            <Field
              label="Created"
              value={
                data.createdAt ? new Date(data.createdAt).toLocaleString('en-GB') : '—'
              }
            />
            <Field label="Created by" value={<span className="bo-mono">{data.createdBy}</span>} />
            <Field
              label="Updated"
              value={
                data.updatedAt ? new Date(data.updatedAt).toLocaleString('en-GB') : '—'
              }
            />
            <Field label="Updated by" value={<span className="bo-mono">{data.updatedBy}</span>} />
            <Field label="Material ID" value={<span className="bo-mono">{data.id}</span>} />
            <Field label="Tenant ID" value={<span className="bo-mono">{data.tenantId}</span>} />
          </div>
        </Section>
      )}

      {activeTab === 'lots' && (
        <Section title="Lots">
          <div className="bo-empty" style={{ padding: '40px 16px' }}>
            <div className="bo-empty__title">Lots tracking ships with the MES module.</div>
            <div className="bo-empty__desc">
              Once MES is wired, this tab will show lot history, batch genealogy, and consumption
              rollups for this material.
            </div>
          </div>
        </Section>
      )}

      <footer className="bo-audit-footer" style={{ marginTop: 24 }}>
        <div className="bo-audit-footer__title">Audit</div>
        <div className="bo-audit-footer__row">
          <span className="bo-audit-footer__label">Created</span>
          <span>
            {data.createdAt ? new Date(data.createdAt).toLocaleString('en-GB') : '—'}
          </span>
          <span className="bo-meta">by</span>
          <span className="bo-mono">{data.createdBy || '—'}</span>
        </div>
        <div className="bo-audit-footer__row">
          <span className="bo-audit-footer__label">Updated</span>
          <span>
            {data.updatedAt ? new Date(data.updatedAt).toLocaleString('en-GB') : '—'}
          </span>
          <span className="bo-meta">by</span>
          <span className="bo-mono">{data.updatedBy || '—'}</span>
        </div>
      </footer>

      {editOpen && (
        <EditIdentityModal
          material={data}
          blockedReason={identityEditBlockedReason}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            mutate(updated, { revalidate: true });
            setEditOpen(false);
            toast.push('Identity updated');
          }}
        />
      )}

      <Modal
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onSubmit={onArchive}
        title="Archive material?"
        subtitle={data.materialCode}
        primaryLabel={actionPending ? 'Archiving…' : 'Archive'}
        disabled={actionPending}
        danger
      >
        <p>
          Archiving sets <code>is_active = false</code>. The material remains in the system for
          audit purposes but will no longer appear in active workflows. This does <strong>not</strong>{' '}
          delete history.
        </p>
      </Modal>

      <Modal
        open={unarchiveOpen}
        onClose={() => setUnarchiveOpen(false)}
        onSubmit={onUnarchive}
        title="Unarchive material?"
        subtitle={data.materialCode}
        primaryLabel={actionPending ? 'Unarchiving…' : 'Unarchive'}
        disabled={actionPending}
      >
        <p>
          Sets <code>is_active = true</code> and restores the material to active workflows.
        </p>
      </Modal>

      <NewVersionDialog
        open={draftOpen}
        onClose={() => setDraftOpen(false)}
        onConfirm={(payload) => onCreateDraft(payload)}
        effectiveVersionNumber={eff?.versionNumber ?? data.currentVersionNumber ?? 'current'}
        nextVersionLabel={undefined}
        pending={actionPending}
      />

      <CancelDraftDialog
        open={cancelDraftOpen}
        onClose={() => setCancelDraftOpen(false)}
        onConfirm={(payload) => onCancelDraft(payload)}
        draftVersionNumber={openDraft?.versionNumber ?? '—'}
        effectiveVersionNumber={eff?.versionNumber}
        pending={actionPending}
      />
    </div>
  );
}

function EditIdentityModal({
  material,
  blockedReason,
  onClose,
  onSaved,
}: {
  material: MaterialDetailResponse;
  blockedReason: string | null;
  onClose: () => void;
  onSaved: (updated: MaterialDetailResponse) => void;
}) {
  const readOnly = !!blockedReason;
  const [name, setName] = useState(material.name);
  const [materialType, setMaterialType] = useState<string>(material.materialType);
  const [baseUom, setBaseUom] = useState(material.baseUom);
  const [physicalState, setPhysicalState] = useState(material.physicalState ?? '');
  const [originCategory, setOriginCategory] = useState(material.originCategory ?? '');
  const [countryOfOrigin, setCountryOfOrigin] = useState(material.countryOfOrigin ?? '');
  const [identityExtended, setIdentityExtended] = useState(
    material.identityExtended ? JSON.stringify(material.identityExtended, null, 2) : '',
  );
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signOpen, setSignOpen] = useState(false);

  const isErpNative = !!material.sourceSystem && material.sourceSystem !== 'PLATFORM';
  const erpFieldDisabled = isErpNative || readOnly;
  const erpHint = isErpNative
    ? 'ERP master for this field. Submit corrections through ERP.'
    : undefined;

  async function submit() {
    setError(null);
    // MM-C7: source_key, source_system, source_type, material_code are system-managed
    // (not in the correctability matrix). Only descriptive overlay fields and
    // type / base_uom (per source-type rules) are correctable here.
    const payload: UpdateMaterialIdentityRequest = { reasonForChange: reason };
    if (name !== material.name) payload.name = name;
    if (materialType !== material.materialType)
      payload.materialType = materialType as UpdateMaterialIdentityRequest['materialType'];
    if (baseUom !== material.baseUom) payload.baseUom = baseUom;
    if ((material.physicalState ?? '') !== physicalState)
      payload.physicalState = (physicalState ||
        undefined) as UpdateMaterialIdentityRequest['physicalState'];
    if ((material.originCategory ?? '') !== originCategory)
      payload.originCategory = (originCategory ||
        undefined) as UpdateMaterialIdentityRequest['originCategory'];
    if ((material.countryOfOrigin ?? '') !== countryOfOrigin)
      payload.countryOfOrigin = countryOfOrigin || undefined;
    if (identityExtended.trim()) {
      try {
        payload.identityExtended = JSON.parse(identityExtended);
      } catch {
        setError('identityExtended must be valid JSON');
        return;
      }
    }
    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }
    if (!isReasonValid(reason)) {
      setError('Reason for change is required (minimum 20 characters).');
      return;
    }
    // Open e-sig modal; actual API call happens after signature.
    setSignOpen(true);
  }

  async function performSave() {
    setSignOpen(false);
    setError(null);
    setSubmitting(true);
    const payload: UpdateMaterialIdentityRequest = { reasonForChange: reason };
    if (name !== material.name) payload.name = name;
    if (materialType !== material.materialType)
      payload.materialType = materialType as UpdateMaterialIdentityRequest['materialType'];
    if (baseUom !== material.baseUom) payload.baseUom = baseUom;
    if ((material.physicalState ?? '') !== physicalState)
      payload.physicalState = (physicalState ||
        undefined) as UpdateMaterialIdentityRequest['physicalState'];
    if ((material.originCategory ?? '') !== originCategory)
      payload.originCategory = (originCategory ||
        undefined) as UpdateMaterialIdentityRequest['originCategory'];
    if ((material.countryOfOrigin ?? '') !== countryOfOrigin)
      payload.countryOfOrigin = countryOfOrigin || undefined;
    if (identityExtended.trim()) {
      try {
        payload.identityExtended = JSON.parse(identityExtended);
      } catch {
        setError('identityExtended must be valid JSON');
        setSubmitting(false);
        return;
      }
    }
    try {
      // Backend gap: PATCH /identity does not accept reason or eSignatureId.
      // Captured client-side; recorded in audit once those fields ship.
      const updated = await updateMaterialIdentity(
        material.id,
        material.tenantId,
        material.siteId,
        payload,
      );
      onSaved(updated);
    } catch (err: unknown) {
      const e = err as { response?: { data?: unknown }; message?: string };
      setError(
        typeof e.response?.data === 'string'
          ? e.response.data
          : JSON.stringify(e.response?.data ?? e.message ?? 'Unknown error'),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bo-modal-scrim" onClick={onClose}>
      <div
        className="bo-modal"
        style={{ maxWidth: 640 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bo-modal__header">
          <h3 className="bo-modal__title">Edit identity</h3>
          <div className="bo-modal__sub">
            <span className="bo-mono">{material.materialCode}</span>
          </div>
        </div>
        <div className="bo-modal__body">
          {readOnly && (
            <div className="bo-alert bo-alert--warning">
              <div>
                <div className="bo-alert__title">Identity is read-only</div>
                <div>{blockedReason}</div>
              </div>
            </div>
          )}
          {error && (
            <div className="bo-alert bo-alert--error">
              <div>
                <div className="bo-alert__title">Update failed</div>
                <div>{error}</div>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input
              label="Material code"
              value={material.materialCode}
              readOnly
              disabled
              className="bo-mono"
              hint="Immutable. Codes cannot be changed once created."
            />
            <Input
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={readOnly}
            />
            <div className="bo-grid bo-grid--two" style={{ marginTop: 0 }}>
              {isErpNative ? (
                <Input
                  label="Material type"
                  value={materialType}
                  readOnly
                  disabled
                  hint="ERP master for material type. Submit corrections through ERP."
                />
              ) : (
                <Select
                  label="Material type"
                  value={materialType}
                  onChange={(e) => setMaterialType(e.target.value)}
                  disabled={readOnly}
                >
                  {MATERIAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              )}
              <Input
                label="Base UoM"
                value={baseUom}
                onChange={(e) => setBaseUom(e.target.value)}
                disabled={erpFieldDisabled}
                hint={erpHint}
              />
            </div>
            <div className="bo-grid bo-grid--two" style={{ marginTop: 0 }}>
              <Select
                label="Physical state"
                value={physicalState}
                onChange={(e) => setPhysicalState(e.target.value)}
                disabled={readOnly}
              >
                <option value="">— None —</option>
                {PHYSICAL_STATES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
              <Select
                label="Origin category"
                value={originCategory}
                onChange={(e) => setOriginCategory(e.target.value)}
                disabled={readOnly}
              >
                <option value="">— None —</option>
                {ORIGIN_CATEGORIES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <Input
              label="Country of origin"
              value={countryOfOrigin}
              onChange={(e) => setCountryOfOrigin(e.target.value.toUpperCase())}
              maxLength={2}
              className="bo-mono"
              disabled={readOnly}
            />
            <Textarea
              label="Identity extended (JSON object)"
              value={identityExtended}
              onChange={(e) => setIdentityExtended(e.target.value)}
              rows={4}
              disabled={readOnly}
            />
            {!readOnly && <ReasonForChange value={reason} onChange={setReason} />}
          </div>
        </div>
        <div className="bo-modal__footer">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            {readOnly ? 'Close' : 'Cancel'}
          </Button>
          {!readOnly && (
            <Button variant="primary" onClick={submit} disabled={submitting}>
              {submitting ? 'Saving…' : 'Save changes'}
            </Button>
          )}
        </div>
      </div>
      <ESignatureModal
        open={signOpen}
        onClose={() => setSignOpen(false)}
        onConfirm={() => performSave()}
        actionVerb="correct identity"
        actionDescription={
          <span>
            <span className="bo-mono">{material.materialCode}</span> ·{' '}
            {reason.slice(0, 80)}
            {reason.length > 80 ? '…' : ''}
          </span>
        }
        defaultMeaning={`Correcting material identity per: ${reason.slice(0, 100)}`}
      />
    </div>
  );
}
