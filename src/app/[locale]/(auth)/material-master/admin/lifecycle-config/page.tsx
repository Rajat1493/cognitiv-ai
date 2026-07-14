'use client';

import * as React from 'react';
import useSWR from 'swr';
import HeaderCard from '@/components/material-master/HeaderCard';
import StatusPill from '@/components/material-master/StatusPill';
import { Input, Select, Checkbox } from '@/components/material-master/Input';
import Button from '@/components/material-master/Button';
import Icon from '@/components/material-master/Icon';
import ReasonForChange, { isReasonValid } from '@/components/material-master/ReasonForChange';
import ESignatureModal from '@/components/material-master/ESignatureModal';
import {
  getLifecycleConfig,
  updateLifecycleConfig,
  addSiteLifecycleConfig,
  deleteLifecycleConfig,
  getLifecycleConfigRoles,
  addLifecycleConfigRole,
  deleteLifecycleConfigRole,
} from '@/lib/api/lifecycle-config';
import { listSigningAccounts } from '@/lib/api/material-ontology';
import { DEFAULT_TENANT_ID, DEFAULT_SITE_ID } from '@/lib/api/material-client';
import type { MaterialLifecycleConfigResponse } from '@/lib/types/lifecycle-config';
import type { SigningAccountResponse } from '@/lib/types/ontology';

const STATE_VOCABULARY = ['Draft', 'Pending_Approval', 'Effective'] as const;
type StateCode = (typeof STATE_VOCABULARY)[number];

const ROLE_CATALOG = [
  'quality_manager',
  'mfg_engineer',
  'mfg_systems_engineer',
  'tenant_admin',
] as const;

function validateChain(chain: string[]): string | null {
  if (chain.length === 0) return 'Chain cannot be empty.';
  if (chain[0] !== 'Draft') return 'First state must be Draft.';
  if (chain[chain.length - 1] !== 'Effective') return 'Last state must be Effective.';
  const seen = new Set<string>();
  for (const c of chain) {
    if (seen.has(c)) return `Duplicate state: ${c}.`;
    seen.add(c);
  }
  return null;
}

function configKey(tenantId: string, siteId: string) {
  return ['lifecycle-config', tenantId, siteId];
}

function rolesKey(configId: string, tenantId: string) {
  return ['lifecycle-config-roles', configId, tenantId];
}

export default function LifecycleConfigPage() {
  const tenantId = DEFAULT_TENANT_ID;
  const siteId = DEFAULT_SITE_ID;

  const { data: config, error: configErr, isLoading: configLoading, mutate: mutateConfig } =
    useSWR<MaterialLifecycleConfigResponse>(
      configKey(tenantId, siteId),
      () => getLifecycleConfig(tenantId, siteId),
    );

  const { data: signingAccounts = [] } = useSWR<SigningAccountResponse[]>(
    ['signing-accounts', tenantId],
    () => listSigningAccounts({ tenantId }),
  );

  const { data: roles = [], mutate: mutateRoles } = useSWR(
    config ? rolesKey(config.id, tenantId) : null,
    () => getLifecycleConfigRoles(config!.id, tenantId),
  );

  // Local draft of editable fields
  const [appChain, setAppChain] = React.useState<string[]>([]);
  const [erpChain, setErpChain] = React.useState<string[]>([]);
  const [erpAutoAdvance, setErpAutoAdvance] = React.useState(false);
  const [erpAutoAdvanceEsig, setErpAutoAdvanceEsig] = React.useState(false);
  const [erpSigningAccountId, setErpSigningAccountId] = React.useState('');
  const [platformAutoAdvance, setPlatformAutoAdvance] = React.useState(false);
  const [platformAutoAdvanceEsig, setPlatformAutoAdvanceEsig] = React.useState(false);
  const [platformSigningAccountId, setPlatformSigningAccountId] = React.useState('');
  const [erpRollingDraftThreshold, setErpRollingDraftThreshold] = React.useState(100);
  const [reason, setReason] = React.useState('');
  const [signOpen, setSignOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [savedToast, setSavedToast] = React.useState<string | null>(null);

  // Sync server state into local draft when config loads
  React.useEffect(() => {
    if (!config) return;
    setAppChain(config.appStateChain ?? []);
    setErpChain(config.erpStateChain ?? []);
    setErpAutoAdvance(config.erpAutoAdvance);
    setErpAutoAdvanceEsig(config.erpAutoAdvancesRequiresEsig);
    setErpSigningAccountId(config.erpSigningAccountId ?? '');
    setPlatformAutoAdvance(config.platformAutoAdvance);
    setPlatformAutoAdvanceEsig(config.platformAutoAdvancesRequiresEsig);
    setPlatformSigningAccountId(config.platformSigningAccountId ?? '');
    setErpRollingDraftThreshold(config.erpRollingDraftThreshold ?? 100);
    setReason('');
  }, [config]);

  const appChainErr = validateChain(appChain);
  const erpChainErr = validateChain(erpChain);
  const thresholdErr = erpRollingDraftThreshold < 1 ? 'Threshold must be at least 1.' : null;
  const erpEsigErr =
    erpAutoAdvanceEsig && !erpSigningAccountId
      ? 'ERP auto-advance with e-signature requires a signing account.'
      : null;
  const platformEsigErr =
    platformAutoAdvanceEsig && !platformSigningAccountId
      ? 'Platform auto-advance with e-signature requires a signing account.'
      : null;

  const validationErrors = [
    appChainErr, erpChainErr, thresholdErr, erpEsigErr, platformEsigErr,
  ].filter(Boolean) as string[];

  const isDirty = config
    ? JSON.stringify(appChain) !== JSON.stringify(config.appStateChain) ||
      JSON.stringify(erpChain) !== JSON.stringify(config.erpStateChain) ||
      erpAutoAdvance !== config.erpAutoAdvance ||
      erpAutoAdvanceEsig !== config.erpAutoAdvancesRequiresEsig ||
      erpSigningAccountId !== (config.erpSigningAccountId ?? '') ||
      platformAutoAdvance !== config.platformAutoAdvance ||
      platformAutoAdvanceEsig !== config.platformAutoAdvancesRequiresEsig ||
      platformSigningAccountId !== (config.platformSigningAccountId ?? '') ||
      erpRollingDraftThreshold !== (config.erpRollingDraftThreshold ?? 100)
    : false;

  const canSave = isDirty && validationErrors.length === 0 && isReasonValid(reason) && !saving;

  function toast(msg: string, ms = 4000) {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), ms);
  }

  async function performSave(esignatureId: string, signatureMeaning: string) {
    if (!config) return;
    setSignOpen(false);
    setSaving(true);
    setActionError(null);
    try {
      await updateLifecycleConfig(
        config.id,
        tenantId,
        config.siteId !== tenantId ? config.siteId : undefined,
        {
          lifecycleConfig: {
            appStateChain: appChain,
            erpStateChain: erpChain,
            erpAutoAdvance,
            erpAutoAdvancesRequiresEsig: erpAutoAdvanceEsig,
            erpSigningAccountId: erpSigningAccountId || undefined,
            platformAutoAdvance,
            platformAutoAdvancesRequiresEsig: platformAutoAdvanceEsig,
            platformSigningAccountId: platformSigningAccountId || undefined,
            erpRollingDraftThreshold,
          },
          reasonForChange: reason,
          esignatureId,
          signatureMeaning,
        },
      );
      await mutateConfig();
      setReason('');
      toast('Lifecycle configuration saved.');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(msg ?? 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddSiteOverride() {
    if (!config) return;
    try {
      await addSiteLifecycleConfig({
        tenantId,
        siteId,
        lifecycleConfig: {
          appStateChain: config.appStateChain,
          erpStateChain: config.erpStateChain,
          erpAutoAdvance: config.erpAutoAdvance,
          erpAutoAdvancesRequiresEsig: config.erpAutoAdvancesRequiresEsig,
          platformAutoAdvance: config.platformAutoAdvance,
          platformAutoAdvancesRequiresEsig: config.platformAutoAdvancesRequiresEsig,
          erpRollingDraftThreshold: config.erpRollingDraftThreshold,
        },
        reasonForChange: 'Site-level override created from admin UI.',
      });
      await mutateConfig();
      toast('Site override created.');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(msg ?? 'Failed to add site override.');
    }
  }

  async function handleDeleteSiteOverride() {
    if (!config || !config.siteId) return;
    try {
      await deleteLifecycleConfig(config.id, tenantId);
      await mutateConfig();
      toast('Site override deleted. Reverted to tenant default.');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(msg ?? 'Failed to delete site override.');
    }
  }

  // Role management
  const middleStates = [
    ...new Set([...appChain, ...erpChain]),
  ].filter((s) => s !== 'Draft' && s !== 'Effective');

  const rolesByState = React.useMemo(() => {
    const m: Record<string, string[]> = {};
    for (const r of roles) {
      m[r.state] = [...(m[r.state] ?? []), r.role];
    }
    return m;
  }, [roles]);

  async function toggleRole(state: string, role: string) {
    if (!config) return;
    const existing = roles.find((r) => r.state === state && r.role === role);
    try {
      if (existing) {
        await deleteLifecycleConfigRole(config.id, existing.id, tenantId);
      } else {
        await addLifecycleConfigRole(config.id, tenantId, { state, role });
      }
      await mutateRoles();
    } catch {
      setActionError('Failed to update role assignment. Please try again.');
    }
  }

  const isSiteOverride = config && config.siteId === siteId && config.tenantId === tenantId;

  // ── Render ────────────────────────────────────────────────────────────────

  if (configLoading) {
    return (
      <div className="bo-page">
        <div className="bo-empty">Loading lifecycle configuration…</div>
      </div>
    );
  }

  if (configErr || !config) {
    return (
      <div className="bo-page">
        <div className="bo-alert bo-alert--error">
          <Icon name="warning" size={16} />
          <div>
            <div className="bo-alert__title">Failed to load lifecycle configuration</div>
            <div>{(configErr as Error)?.message ?? 'Unknown error'}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <h1 className="bo-page-title" style={{ marginTop: 0 }}>
        Lifecycle configuration
      </h1>
      <HeaderCard
        crumbs={[{ label: 'Admin' }, { label: 'Lifecycle configuration' }]}
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            {isSiteOverride ? (
              <Button
                variant="ghost"
                size="md"
                iconLeft={<Icon name="archive" size={14} />}
                onClick={handleDeleteSiteOverride}
              >
                Delete site override
              </Button>
            ) : (
              <Button
                variant="tertiary"
                size="md"
                iconLeft={<Icon name="plus" size={14} />}
                onClick={handleAddSiteOverride}
              >
                Add site override
              </Button>
            )}
          </div>
        }
      />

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

      {/* Config scope info */}
      <div className="bo-card bo-section-card">
        <div className="bo-section-card__head">
          <div className="bo-section-card__title">Configuration scope</div>
        </div>
        <div className="bo-section-card__body">
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <StatusPill kind={isSiteOverride ? 'info' : 'neutral'} showIcon={false}>
              {isSiteOverride ? 'Site override' : 'Tenant default'}
            </StatusPill>
            <span className="bo-meta">Config ID: <span className="bo-mono">{config.id}</span></span>
            {config.isArchived && (
              <StatusPill kind="archived" showIcon={false}>Archived</StatusPill>
            )}
          </div>
        </div>
      </div>

      <ChainEditor
        title="APP_NATIVE chain"
        chain={appChain}
        error={appChainErr}
        onMove={(idx, dir) => {
          const next = [...appChain];
          const t = idx + dir;
          if (t >= 0 && t < next.length) { [next[idx], next[t]] = [next[t], next[idx]]; }
          setAppChain(next);
        }}
        onRemove={(idx) => setAppChain(appChain.filter((_, i) => i !== idx))}
        onAdd={(code) => {
          if (appChain.includes(code)) return;
          const next = [...appChain];
          const ei = next.indexOf('Effective');
          ei >= 0 ? next.splice(ei, 0, code) : next.push(code);
          setAppChain(next);
        }}
      />

      <ChainEditor
        title="ERP_NATIVE chain"
        chain={erpChain}
        error={erpChainErr}
        onMove={(idx, dir) => {
          const next = [...erpChain];
          const t = idx + dir;
          if (t >= 0 && t < next.length) { [next[idx], next[t]] = [next[t], next[idx]]; }
          setErpChain(next);
        }}
        onRemove={(idx) => setErpChain(erpChain.filter((_, i) => i !== idx))}
        onAdd={(code) => {
          if (erpChain.includes(code)) return;
          const next = [...erpChain];
          const ei = next.indexOf('Effective');
          ei >= 0 ? next.splice(ei, 0, code) : next.push(code);
          setErpChain(next);
        }}
      />

      {/* ERP auto-advance */}
      <div className="bo-card bo-section-card">
        <div className="bo-section-card__head">
          <div className="bo-section-card__title">ERP auto-advance</div>
        </div>
        <div className="bo-section-card__body">
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr' }}>
            <Checkbox
              label="ERP auto-advance to Effective"
              desc="Drives MM-C2 sub-cases and MM-C4 path A vs. B selection."
              checked={erpAutoAdvance}
              onChange={setErpAutoAdvance}
            />
            <Checkbox
              label="Auto-advance requires e-signature"
              checked={erpAutoAdvanceEsig}
              onChange={setErpAutoAdvanceEsig}
              disabled={!erpAutoAdvance}
            />
            <Select
              label="ERP signing account"
              value={erpSigningAccountId}
              onChange={(e) => setErpSigningAccountId(e.target.value)}
              disabled={!erpAutoAdvanceEsig}
              error={erpEsigErr ?? undefined}
            >
              <option value="">— None —</option>
              {signingAccounts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.accountName}{!s.isActive ? ' (inactive)' : ''}
                </option>
              ))}
            </Select>
            <Input
              label="ERP rolling-Draft threshold"
              type="number"
              min={1}
              value={String(erpRollingDraftThreshold)}
              onChange={(e) => setErpRollingDraftThreshold(Number(e.target.value) || 0)}
              error={thresholdErr ?? undefined}
              hint="MM-C4 path C threshold."
            />
          </div>
        </div>
      </div>

      {/* Platform auto-advance */}
      <div className="bo-card bo-section-card">
        <div className="bo-section-card__head">
          <div className="bo-section-card__title">Platform auto-advance</div>
        </div>
        <div className="bo-section-card__body">
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr' }}>
            <Checkbox
              label="Platform auto-advance to Effective"
              checked={platformAutoAdvance}
              onChange={setPlatformAutoAdvance}
            />
            <Checkbox
              label="Auto-advance requires e-signature"
              checked={platformAutoAdvanceEsig}
              onChange={setPlatformAutoAdvanceEsig}
              disabled={!platformAutoAdvance}
            />
            <Select
              label="Platform signing account"
              value={platformSigningAccountId}
              onChange={(e) => setPlatformSigningAccountId(e.target.value)}
              disabled={!platformAutoAdvanceEsig}
              error={platformEsigErr ?? undefined}
            >
              <option value="">— None —</option>
              {signingAccounts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.accountName}{!s.isActive ? ' (inactive)' : ''}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {/* Per-state role assignments */}
      <div className="bo-card bo-section-card">
        <div className="bo-section-card__head">
          <div className="bo-section-card__title">Per-state role assignments</div>
        </div>
        <div className="bo-section-card__body">
          {middleStates.length === 0 ? (
            <div className="bo-meta">
              No middle states in either chain. Add a middle state (e.g. Pending_Approval) to
              assign roles.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {middleStates.map((state) => (
                <div key={state}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <StatusPill kind="pending">{state}</StatusPill>
                    <span className="bo-meta">Roles allowed to transition out of {state}</span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                      gap: 6,
                    }}
                  >
                    {ROLE_CATALOG.map((role) => (
                      <Checkbox
                        key={role}
                        id={`role-${state}-${role}`}
                        label={<span className="bo-mono">{role}</span>}
                        checked={(rolesByState[state] ?? []).includes(role)}
                        onChange={() => toggleRole(state, role)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Save */}
      <div className="bo-card bo-section-card">
        <div className="bo-section-card__head">
          <div className="bo-section-card__title">Save</div>
        </div>
        <div className="bo-section-card__body">
          {validationErrors.length > 0 && (
            <div className="bo-alert bo-alert--error" style={{ marginBottom: 12 }}>
              <div>
                <div className="bo-alert__title">Fix the following before saving</div>
                <ul style={{ margin: '6px 0 0 18px' }}>
                  {validationErrors.map((e) => <li key={e}>{e}</li>)}
                </ul>
              </div>
            </div>
          )}
          <ReasonForChange
            value={reason}
            onChange={setReason}
            label="Reason for change (≥20 chars)"
            placeholder="e.g. Adding Pending_Approval state to APP_NATIVE chain per QMS change request CR-2026-014"
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <Button variant="primary" onClick={() => setSignOpen(true)} disabled={!canSave}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                if (config) {
                  setAppChain(config.appStateChain ?? []);
                  setErpChain(config.erpStateChain ?? []);
                  setErpAutoAdvance(config.erpAutoAdvance);
                  setErpAutoAdvanceEsig(config.erpAutoAdvancesRequiresEsig);
                  setErpSigningAccountId(config.erpSigningAccountId ?? '');
                  setPlatformAutoAdvance(config.platformAutoAdvance);
                  setPlatformAutoAdvanceEsig(config.platformAutoAdvancesRequiresEsig);
                  setPlatformSigningAccountId(config.platformSigningAccountId ?? '');
                  setErpRollingDraftThreshold(config.erpRollingDraftThreshold ?? 100);
                }
                setReason('');
              }}
              disabled={!isDirty}
            >
              Discard changes
            </Button>
          </div>
        </div>
      </div>

      <ESignatureModal
        open={signOpen}
        onClose={() => setSignOpen(false)}
        onConfirm={({ eSignatureId, signatureMeaning }) => { performSave(eSignatureId, signatureMeaning); }}
        actionVerb="update lifecycle config"
        actionDescription={<span>{reason.slice(0, 80)}{reason.length > 80 ? '…' : ''}</span>}
        defaultMeaning={`Updating lifecycle config per: ${reason.slice(0, 100)}`}
      />
    </>
  );
}

function ChainEditor({
  title,
  chain,
  error,
  onMove,
  onRemove,
  onAdd,
}: {
  title: string;
  chain: string[];
  error: string | null;
  onMove: (idx: number, dir: -1 | 1) => void;
  onRemove: (idx: number) => void;
  onAdd: (code: StateCode) => void;
}) {
  const [picker, setPicker] = React.useState<StateCode | ''>('');
  const available = STATE_VOCABULARY.filter((v) => !chain.includes(v));

  return (
    <div className="bo-card bo-section-card">
      <div className="bo-section-card__head">
        <div className="bo-section-card__title">{title}</div>
        {error ? (
          <StatusPill kind="danger" showIcon={false}>{error}</StatusPill>
        ) : (
          <StatusPill kind="success" showIcon={false}>Valid</StatusPill>
        )}
      </div>
      <div className="bo-section-card__body">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {chain.map((code, idx) => {
            const locked = idx === 0 || idx === chain.length - 1;
            return (
              <div
                key={`${code}-${idx}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  border: '1px solid var(--bo-line-2)',
                  borderRadius: 6,
                  background: 'var(--bo-surface)',
                }}
              >
                <span className="bo-meta" style={{ width: 18 }}>#{idx + 1}</span>
                <StatusPill
                  kind={code === 'Draft' ? 'draft' : code === 'Effective' ? 'effective' : 'pending'}
                >
                  {code}
                </StatusPill>
                {locked && (
                  <span className="bo-meta">
                    {idx === 0 ? '(first must be Draft)' : '(last must be Effective)'}
                  </span>
                )}
                <span style={{ flex: 1 }} />
                <button
                  type="button"
                  className="bo-btn bo-btn--ghost bo-btn--sm"
                  onClick={() => onMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move up"
                >
                  <Icon name="chevronUp" size={12} />
                </button>
                <button
                  type="button"
                  className="bo-btn bo-btn--ghost bo-btn--sm"
                  onClick={() => onMove(idx, 1)}
                  disabled={idx === chain.length - 1}
                  aria-label="Move down"
                >
                  <Icon name="chevronDown" size={12} />
                </button>
                <button
                  type="button"
                  className="bo-btn bo-btn--ghost bo-btn--sm"
                  onClick={() => onRemove(idx)}
                  disabled={locked}
                  aria-label="Remove"
                >
                  <Icon name="x" size={12} />
                </button>
              </div>
            );
          })}
        </div>
        {available.length > 0 && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginTop: 12 }}>
            <Select
              label="Add state"
              value={picker}
              onChange={(e) => setPicker(e.target.value as StateCode | '')}
              style={{ minWidth: 220 }}
            >
              <option value="">— Pick a state —</option>
              {available.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </Select>
            <Button
              variant="tertiary"
              size="md"
              disabled={!picker}
              onClick={() => { if (picker) { onAdd(picker); setPicker(''); } }}
            >
              Add
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
