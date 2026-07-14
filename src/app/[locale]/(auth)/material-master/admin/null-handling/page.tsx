'use client';

import * as React from 'react';
import useSWR from 'swr';
import HeaderCard from '@/components/material-master/HeaderCard';
import StatusPill from '@/components/material-master/StatusPill';
import { SearchInput, Select, Input } from '@/components/material-master/Input';
import Button from '@/components/material-master/Button';
import Icon from '@/components/material-master/Icon';
import ReasonForChange, { isReasonValid } from '@/components/material-master/ReasonForChange';
import ESignatureModal from '@/components/material-master/ESignatureModal';
import { listNullHandling, updateNullHandling, deleteNullHandling } from '@/lib/api/null-handling';
import { DEFAULT_TENANT_ID, DEFAULT_SITE_ID } from '@/lib/api/material-client';
import type { NullHandlingMode, NullHandlingResponse } from '@/lib/types/null-handling';

const MODES: NullHandlingMode[] = [
  'APPLY_NULL',
  'PRESERVE_PRIOR',
  'TREAT_NULL_AS_DEFAULT',
  'APPLY_EXPLICIT_NULL_PRESERVE_OMITTED',
];

const SAFETY_CRITICAL_FIELDS = new Set([
  'allergens_present',
  'regulated_substance_flags',
  'tse_bse_risk_tier',
  'hazmat_classification',
]);

const SOURCE_SYSTEMS_FILTER = [
  'All',
  'SAP_S4HANA',
  'ORACLE_FUSION',
  'DYNAMICS_365',
  'INFOR',
  'NETSUITE',
  'ODOO',
];

function nullHandlingKey(tenantId: string, siteId: string, sourceSystem?: string) {
  return ['null-handling', tenantId, siteId, sourceSystem ?? 'All'];
}

export default function NullHandlingPage() {
  const tenantId = DEFAULT_TENANT_ID;
  const siteId = DEFAULT_SITE_ID;

  const [q, setQ] = React.useState('');
  const [src, setSrc] = React.useState('All');
  const [safetyOnly, setSafetyOnly] = React.useState(false);
  const [editing, setEditing] = React.useState<NullHandlingResponse | null>(null);
  const [savedToast, setSavedToast] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const { data: rows = [], isLoading, error, mutate } = useSWR<NullHandlingResponse[]>(
    nullHandlingKey(tenantId, siteId, src === 'All' ? undefined : src),
    () =>
      listNullHandling({
        tenantId,
        siteId,
        sourceSystem: src === 'All' ? undefined : src,
      }),
  );

  const visible = rows.filter(
    (r) =>
      (q === '' || r.fieldName.toLowerCase().includes(q.toLowerCase())) &&
      (!safetyOnly || SAFETY_CRITICAL_FIELDS.has(r.fieldName)),
  );

  function toast(msg: string, ms = 4000) {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), ms);
  }

  async function applyEdit(
    row: NullHandlingResponse,
    mode: NullHandlingMode,
    defaultValue: string | undefined,
    reason: string,
    esignatureId: string,
    signatureMeaning: string,
  ) {
    setActionError(null);
    try {
      await updateNullHandling(row.id, {
        mode,
        tenantId,
        siteId,
        defaultValue: defaultValue || undefined,
        reasonForChange: reason,
        esignatureId,
        signatureMeaning,
      });
      await mutate();
      toast(`Saved ${row.fieldName} (${row.sourceSystem}).`);
      setEditing(null);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(msg ?? 'Failed to save. Please try again.');
    }
  }

  async function resetToDefault(row: NullHandlingResponse) {
    setActionError(null);
    try {
      await deleteNullHandling(row.id, {
        tenantId,
        signature: { reasonForChange: `Reset ${row.fieldName} to platform default.` },
      });
      await mutate();
      toast(`Reset ${row.fieldName} to platform default.`);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(msg ?? 'Failed to reset. Platform-seeded rows may require a reason.');
    }
  }

  return (
    <>
      <h1 className="bo-page-title" style={{ marginTop: 0 }}>
        ERP NULL handling
      </h1>
      <HeaderCard crumbs={[{ label: 'Admin' }, { label: 'ERP NULL handling' }]} />

      {savedToast && (
        <div className="bo-alert bo-alert--info" style={{ marginBottom: 12 }}>
          <Icon name="check" size={14} />
          <div>{savedToast}</div>
        </div>
      )}

      {actionError && (
        <div className="bo-alert bo-alert--error" style={{ marginBottom: 12 }}>
          <Icon name="warning" size={14} />
          <div>{actionError}</div>
        </div>
      )}

      <div className="bo-card bo-filter-bar" style={{ gridTemplateColumns: '2fr 1fr 1fr' }}>
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Field name…"
          label="Field"
        />
        <Select label="Source system" value={src} onChange={(e) => setSrc(e.target.value)}>
          {SOURCE_SYSTEMS_FILTER.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <Select
          label="Safety-critical"
          value={safetyOnly ? 'yes' : 'all'}
          onChange={(e) => setSafetyOnly(e.target.value === 'yes')}
        >
          <option value="all">All</option>
          <option value="yes">Safety-critical only</option>
        </Select>
      </div>

      <div className="bo-card">
        {isLoading ? (
          <div className="bo-empty" style={{ padding: '32px 16px' }}>Loading…</div>
        ) : error ? (
          <div className="bo-alert bo-alert--error">
            <Icon name="warning" size={16} />
            <div>
              <div className="bo-alert__title">Failed to load null-handling config</div>
              <div>{(error as Error)?.message ?? 'Unknown error'}</div>
            </div>
          </div>
        ) : (
          <table className="bo-diff-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Source system</th>
                <th>Mode</th>
                <th>Origin</th>
                <th>Safety</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className="bo-empty" style={{ padding: '24px 16px' }}>
                      <div className="bo-empty__title">No matching rows</div>
                      <div className="bo-empty__desc">Adjust filters to see more.</div>
                    </div>
                  </td>
                </tr>
              )}
              {visible.map((r) => {
                const safety = SAFETY_CRITICAL_FIELDS.has(r.fieldName);
                const dangerousMode = safety && r.mode === 'APPLY_NULL';
                const isOverridden = !r.isPlatformSeeded;
                return (
                  <tr key={r.id}>
                    <td className="bo-mono">
                      {r.fieldName}
                      {r.mode === 'TREAT_NULL_AS_DEFAULT' && r.defaultValue && (
                        <div className="bo-meta" style={{ marginTop: 2 }}>
                          default: <span className="bo-mono">{r.defaultValue}</span>
                        </div>
                      )}
                    </td>
                    <td>{r.sourceSystem}</td>
                    <td>
                      <StatusPill
                        kind={dangerousMode ? 'danger' : r.mode === 'APPLY_NULL' ? 'warning' : 'neutral'}
                        showIcon={false}
                      >
                        {r.mode}
                      </StatusPill>
                    </td>
                    <td>
                      <StatusPill kind={isOverridden ? 'info' : 'neutral'} showIcon={false}>
                        {isOverridden ? 'Tenant override' : 'Platform default'}
                      </StatusPill>
                    </td>
                    <td>
                      {safety ? (
                        <StatusPill kind="danger" showIcon={false}>Safety-critical</StatusPill>
                      ) : (
                        <span className="bo-meta">—</span>
                      )}
                    </td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="bo-btn bo-btn--ghost bo-btn--sm"
                        onClick={() => setEditing(r)}
                      >
                        Edit
                      </button>
                      {isOverridden && (
                        <button
                          type="button"
                          className="bo-btn bo-btn--ghost bo-btn--sm"
                          onClick={() => resetToDefault(r)}
                          title="Reset to platform default."
                        >
                          Reset
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <EditNullHandlingDialog
          row={editing}
          onClose={() => setEditing(null)}
          onSave={applyEdit}
        />
      )}
    </>
  );
}

function EditNullHandlingDialog({
  row,
  onClose,
  onSave,
}: {
  row: NullHandlingResponse;
  onClose: () => void;
  onSave: (
    row: NullHandlingResponse,
    mode: NullHandlingMode,
    defaultValue: string | undefined,
    reason: string,
    esignatureId: string,
    signatureMeaning: string,
  ) => void;
}) {
  const [mode, setMode] = React.useState<NullHandlingMode>(row.mode);
  const [defaultValue, setDefaultValue] = React.useState(row.defaultValue ?? '');
  const [reason, setReason] = React.useState('');
  const [signOpen, setSignOpen] = React.useState(false);
  const [safetyConfirmOpen, setSafetyConfirmOpen] = React.useState(false);
  const [safetyAcknowledged, setSafetyAcknowledged] = React.useState(false);

  const safety = SAFETY_CRITICAL_FIELDS.has(row.fieldName);
  const dangerousMode = safety && mode === 'APPLY_NULL';
  const defaultRefRequired = mode === 'TREAT_NULL_AS_DEFAULT';
  const defaultRefMissing = defaultRefRequired && defaultValue.trim() === '';
  const reasonOk = isReasonValid(reason);
  const canProceed = reasonOk && !defaultRefMissing;

  function startSave() {
    if (!canProceed) return;
    if (dangerousMode && !safetyAcknowledged) {
      setSafetyConfirmOpen(true);
      return;
    }
    setSignOpen(true);
  }

  return (
    <div className="bo-modal-scrim" onClick={onClose}>
      <div
        className="bo-modal"
        style={{ maxWidth: 560 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bo-modal__header">
          <h3 className="bo-modal__title">
            Edit NULL handling · <span className="bo-mono">{row.fieldName}</span>
          </h3>
          <div className="bo-modal__sub">
            <span className="bo-mono">{row.sourceSystem}</span>
            {safety && (
              <>
                {' '}·{' '}
                <StatusPill kind="danger" showIcon={false}>Safety-critical</StatusPill>
              </>
            )}
          </div>
        </div>
        <div className="bo-modal__body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Select
              label="Mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as NullHandlingMode)}
              hint={modeHint(mode)}
            >
              {MODES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
            {defaultRefRequired && (
              <Input
                label="Default value reference"
                value={defaultValue}
                onChange={(e) => setDefaultValue(e.target.value)}
                placeholder="e.g. const:25 or ref:tenant_default.shelf_life"
                error={defaultRefMissing ? 'Required when mode is TREAT_NULL_AS_DEFAULT.' : undefined}
              />
            )}
            {dangerousMode && (
              <div className="bo-alert bo-alert--warning">
                <Icon name="warning" size={14} />
                <div>
                  <div className="bo-alert__title">Safety-critical APPLY_NULL</div>
                  <div>
                    This will emit a{' '}
                    <span className="bo-mono">TENANT_OVERRODE_SAFETY_CRITICAL_NULL_HANDLING</span>{' '}
                    compliance audit event and requires an extra confirmation step.
                  </div>
                </div>
              </div>
            )}
            <ReasonForChange value={reason} onChange={setReason} />
            {row.isPlatformSeeded && (
              <div className="bo-meta">
                Platform-seeded row. Cannot be deleted — can only be edited or reset to default.
              </div>
            )}
          </div>
        </div>
        <div className="bo-modal__footer">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={startSave} disabled={!canProceed}>Save</Button>
        </div>
      </div>

      {safetyConfirmOpen && (
        <div
          className="bo-modal-scrim"
          onClick={() => setSafetyConfirmOpen(false)}
          style={{ zIndex: 1000 }}
        >
          <div
            className="bo-modal bo-modal--danger"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bo-modal__header">
              <h3 className="bo-modal__title bo-modal__title--danger">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Icon name="warning" size={16} />
                  Confirm safety-critical override
                </span>
              </h3>
            </div>
            <div className="bo-modal__body">
              <p>
                You are setting <span className="bo-mono">{row.fieldName}</span> to{' '}
                <strong>APPLY_NULL</strong>. ERP NULLs will clear this safety-critical field
                silently from this point forward.
              </p>
              <p>
                A compliance audit event{' '}
                <span className="bo-mono">TENANT_OVERRODE_SAFETY_CRITICAL_NULL_HANDLING</span>{' '}
                will be recorded.
              </p>
            </div>
            <div className="bo-modal__footer">
              <Button variant="ghost" onClick={() => setSafetyConfirmOpen(false)}>Back</Button>
              <Button
                variant="danger"
                onClick={() => {
                  setSafetyAcknowledged(true);
                  setSafetyConfirmOpen(false);
                  setSignOpen(true);
                }}
              >
                I understand, proceed to sign
              </Button>
            </div>
          </div>
        </div>
      )}

      <ESignatureModal
        open={signOpen}
        onClose={() => setSignOpen(false)}
        onConfirm={({ eSignatureId, signatureMeaning }) => {
          onSave(
            row,
            mode,
            defaultRefRequired ? defaultValue.trim() : undefined,
            reason,
            eSignatureId,
            signatureMeaning,
          );
        }}
        actionVerb="update NULL handling"
        actionDescription={
          <span>
            <span className="bo-mono">{row.fieldName}</span> · {mode} ·{' '}
            {reason.slice(0, 60)}{reason.length > 60 ? '…' : ''}
          </span>
        }
        defaultMeaning={`Updating NULL handling for ${row.fieldName} (${mode}) per: ${reason.slice(0, 100)}`}
      />
    </div>
  );
}

function modeHint(m: NullHandlingMode): string {
  switch (m) {
    case 'APPLY_NULL':
      return 'ERP sends NULL or omits → set field to NULL.';
    case 'PRESERVE_PRIOR':
      return 'ERP sends NULL or omits → keep existing value.';
    case 'TREAT_NULL_AS_DEFAULT':
      return 'ERP sends NULL or omits → fall back to a configured default.';
    case 'APPLY_EXPLICIT_NULL_PRESERVE_OMITTED':
      return 'Explicit NULL clears; omission preserves. Falls back to PRESERVE_PRIOR if connector format cannot distinguish.';
  }
}
