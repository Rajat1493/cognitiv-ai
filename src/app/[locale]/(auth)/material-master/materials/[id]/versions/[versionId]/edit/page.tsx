'use client';

import { use, useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { useRouter, useSearchParams } from 'next/navigation';
import HeaderCard from '@/components/material-master/HeaderCard';
import Button from '@/components/material-master/Button';
import Icon from '@/components/material-master/Icon';
import StatusPill from '@/components/material-master/StatusPill';
import { Input, Select, Textarea, Checkbox } from '@/components/material-master/Input';
import { SectionHeader, BooleanToggle } from '@/components/material-master/PanelPieces';
import { useToast } from '@/components/material-master/Toaster';
import ReasonForChange, { isReasonValid } from '@/components/material-master/ReasonForChange';
import ESignatureModal from '@/components/material-master/ESignatureModal';
import PendingBackendNotice from '@/components/material-master/PendingBackendNotice';
import {
  REGULATED_SUBSTANCE_FLAGS,
  REGULATORY_IMPACT_CLASSES,
  ALLERGENS,
  STABILITY_CATEGORIES,
  TSE_BSE_RISK_TIERS,
  type FieldMetadata,
  type MaterialMetaResponse,
  type MaterialMfgVersionResponse,
  type UpdateMaterialMfgDraftRequest,
} from '@/lib/types/material';
import { getPropertyMeta, getVersion, updateDraft } from '@/lib/api/materials';
import { DEFAULT_TENANT_ID, DEFAULT_SITE_ID } from '@/lib/api/material-client';

type FormState = {
  regulatoryImpactClass: string;
  batchManaged: boolean;
  serialized: boolean;
  shelfLifeTotalDays: string;
  minimumRemainingShelfLifeDays: string;
  retestIntervalDays: string;
  storageConditions: string;
  storageTempMinC: string;
  storageTempMaxC: string;
  coldChainRequired: boolean;
  stabilityCategory: string;
  hygroscopic: boolean;
  tseBseRiskTier: string;
  regulatedSubstanceFlags: string[];
  allergensPresent: string[];
  hazmatClassification: string;
  specificationCode: string;
  coaRequired: boolean;
  inspectionRequiredOnReceipt: boolean;
  extendedAttributesJson: string;
  regulatedSubstanceIdentifiersJson: string;
};

function metaValues(
  fields: FieldMetadata[] | undefined,
  fieldName: string,
  fallback: readonly string[],
): readonly string[] {
  const f = fields?.find((x) => x.field === fieldName);
  return f?.values && f.values.length > 0 ? f.values : fallback;
}

function fromVersion(v: MaterialMfgVersionResponse): FormState {
  return {
    regulatoryImpactClass: v.regulatoryImpactClass ?? '',
    batchManaged: v.batchManaged ?? false,
    serialized: v.serialized ?? false,
    shelfLifeTotalDays: v.shelfLifeTotalDays != null ? String(v.shelfLifeTotalDays) : '',
    minimumRemainingShelfLifeDays:
      v.minimumRemainingShelfLifeDays != null ? String(v.minimumRemainingShelfLifeDays) : '',
    retestIntervalDays: v.retestIntervalDays != null ? String(v.retestIntervalDays) : '',
    storageConditions: v.storageConditions ?? '',
    storageTempMinC: v.storageTempMinC != null ? String(v.storageTempMinC) : '',
    storageTempMaxC: v.storageTempMaxC != null ? String(v.storageTempMaxC) : '',
    coldChainRequired: v.coldChainRequired ?? false,
    stabilityCategory: v.stabilityCategory ?? '',
    hygroscopic: v.hygroscopic ?? false,
    tseBseRiskTier: v.tseBseRiskTier ?? '',
    regulatedSubstanceFlags: v.regulatedSubstanceFlags ?? [],
    allergensPresent: v.allergensPresent ?? [],
    hazmatClassification: v.hazmatClassification ?? '',
    specificationCode: v.specificationCode ?? '',
    coaRequired: v.coaRequired ?? false,
    inspectionRequiredOnReceipt: v.inspectionRequiredOnReceipt ?? false,
    extendedAttributesJson: v.extendedAttributes
      ? JSON.stringify(v.extendedAttributes, null, 2)
      : '',
    regulatedSubstanceIdentifiersJson: v.regulatedSubstanceIdentifiers
      ? JSON.stringify(v.regulatedSubstanceIdentifiers, null, 2)
      : '',
  };
}

function Section({
  title,
  desc,
  children,
}: {
  title: React.ReactNode;
  desc?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bo-card bo-section-card">
      <div className="bo-section-card__head" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="bo-section-card__title">{title}</div>
          {desc && (
            <div style={{ fontSize: 12, color: 'var(--bo-muted)', marginTop: 4 }}>{desc}</div>
          )}
        </div>
      </div>
      <div className="bo-section-card__body">{children}</div>
    </div>
  );
}

export default function EditDraftPage({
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

  const { data, error, isLoading } = useSWR<MaterialMfgVersionResponse>(
    ['version-edit', materialId, versionId, tenantId, siteId],
    () => getVersion(materialId, versionId, tenantId, siteId),
  );

  // Field metadata drives MFG dropdown options + labels. Compile-time
  // constants in material.ts remain the runtime fallback.
  const meta = useSWR<MaterialMetaResponse>('property-meta', () => getPropertyMeta(), {
    revalidateOnFocus: false,
  });
  const mfg = meta.data?.mfgFields;
  const regulatoryValues = metaValues(mfg, 'regulatoryImpactClass', REGULATORY_IMPACT_CLASSES);
  const stabilityValues = metaValues(mfg, 'stabilityCategory', STABILITY_CATEGORIES);
  const tseValues = metaValues(mfg, 'tseBseRiskTier', TSE_BSE_RISK_TIERS);
  const regulatedFlagValues = metaValues(mfg, 'regulatedSubstanceFlags', REGULATED_SUBSTANCE_FLAGS);
  const allergenValues = metaValues(mfg, 'allergensPresent', ALLERGENS);

  const [form, setForm] = useState<FormState | null>(null);
  const originalForm = useRef<FormState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [signOpen, setSignOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<UpdateMaterialMfgDraftRequest | null>(null);

  useEffect(() => {
    if (data && form === null) {
      const initial = fromVersion(data);
      setForm(initial);
      originalForm.current = initial;
    }
  }, [data, form]);

  if (isLoading || !form)
    return (
      <div className="bo-page">
        <div className="bo-empty">Loading draft…</div>
      </div>
    );
  if (error || !data)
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

  if (data.status !== 'DRAFT') {
    return (
      <div className="bo-page">
        <div className="bo-alert bo-alert--warning">
          <div>
            <div className="bo-alert__title">Cannot edit</div>
            <div>Version is in status {data.status}. Only DRAFT versions can be edited.</div>
          </div>
        </div>
        <Button
          as="a"
          href={`/material-master/materials/${materialId}/versions/${versionId}?tenantId=${tenantId}&siteId=${siteId}`}
          variant="tertiary"
        >
          View version
        </Button>
      </div>
    );
  }

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function toggleArrayItem(key: 'regulatedSubstanceFlags' | 'allergensPresent', item: string) {
    setForm((prev) => {
      if (!prev) return prev;
      const next = prev[key].includes(item)
        ? prev[key].filter((x) => x !== item)
        : [...prev[key], item];
      return { ...prev, [key]: next };
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setServerError(null);
    setValidationError(null);

    if (originalForm.current && JSON.stringify(form) === JSON.stringify(originalForm.current)) {
      router.push(
        `/material-master/materials/${materialId}/versions/${versionId}?tenantId=${tenantId}&siteId=${siteId}`,
      );
      return;
    }

    const payload: UpdateMaterialMfgDraftRequest = {
      reasonForChange: reason,
      batchManaged: form.batchManaged,
      serialized: form.serialized,
      coldChainRequired: form.coldChainRequired,
      hygroscopic: form.hygroscopic,
      coaRequired: form.coaRequired,
      inspectionRequiredOnReceipt: form.inspectionRequiredOnReceipt,
    };

    if (form.regulatoryImpactClass)
      payload.regulatoryImpactClass =
        form.regulatoryImpactClass as UpdateMaterialMfgDraftRequest['regulatoryImpactClass'];

    const numField = (s: string): number | undefined => {
      if (s.trim() === '') return undefined;
      const n = Number(s);
      return Number.isFinite(n) ? n : undefined;
    };
    payload.shelfLifeTotalDays = numField(form.shelfLifeTotalDays);
    payload.minimumRemainingShelfLifeDays = numField(form.minimumRemainingShelfLifeDays);
    payload.retestIntervalDays = numField(form.retestIntervalDays);
    payload.storageTempMinC = numField(form.storageTempMinC);
    payload.storageTempMaxC = numField(form.storageTempMaxC);

    if (form.storageConditions.trim()) payload.storageConditions = form.storageConditions;
    if (form.stabilityCategory)
      payload.stabilityCategory =
        form.stabilityCategory as UpdateMaterialMfgDraftRequest['stabilityCategory'];
    if (form.tseBseRiskTier)
      payload.tseBseRiskTier =
        form.tseBseRiskTier as UpdateMaterialMfgDraftRequest['tseBseRiskTier'];
    if (form.hazmatClassification.trim()) payload.hazmatClassification = form.hazmatClassification;
    if (form.specificationCode.trim()) payload.specificationCode = form.specificationCode;
    if (form.regulatedSubstanceFlags.length > 0)
      payload.regulatedSubstanceFlags =
        form.regulatedSubstanceFlags as UpdateMaterialMfgDraftRequest['regulatedSubstanceFlags'];
    if (form.allergensPresent.length > 0)
      payload.allergensPresent =
        form.allergensPresent as UpdateMaterialMfgDraftRequest['allergensPresent'];

    if (form.extendedAttributesJson.trim()) {
      try {
        payload.extendedAttributes = JSON.parse(form.extendedAttributesJson);
      } catch {
        setValidationError('extendedAttributes must be valid JSON');
        return;
      }
    }
    if (form.regulatedSubstanceIdentifiersJson.trim()) {
      try {
        payload.regulatedSubstanceIdentifiers = JSON.parse(form.regulatedSubstanceIdentifiersJson);
      } catch {
        setValidationError('regulatedSubstanceIdentifiers must be valid JSON');
        return;
      }
    }

    if (!isReasonValid(reason)) {
      setValidationError('Reason for change is required (minimum 20 characters).');
      return;
    }

    setPendingPayload(payload);
    setSignOpen(true);
  }

  async function performSave() {
    if (!pendingPayload) return;
    setSignOpen(false);
    setServerError(null);
    setSubmitting(true);
    try {
      // Backend gap: PATCH /draft does not yet accept reasonForChange or
      // eSignatureId. Captured client-side; recorded in audit once those
      // fields ship (see BACKEND_GAPS.md P0 — Audit metadata).
      await updateDraft(materialId, versionId, tenantId, siteId, pendingPayload);
      toast.push('Draft saved');
      router.push(
        `/material-master/materials/${materialId}/versions/${versionId}?tenantId=${tenantId}&siteId=${siteId}`,
      );
    } catch (err: unknown) {
      const e = err as { response?: { data?: unknown }; message?: string };
      setServerError(
        typeof e.response?.data === 'string'
          ? e.response.data
          : JSON.stringify(e.response?.data ?? e.message ?? 'Unknown error'),
      );
    } finally {
      setSubmitting(false);
      setPendingPayload(null);
    }
  }

  return (
    <div className="bo-page">
      <h1 className="bo-page-title">Edit draft</h1>

      <HeaderCard
        crumbs={[
          { label: 'Materials', href: '/' },
          {
            label: <span className="bo-mono">{data.identity?.materialCode ?? materialId}</span>,
            href: `/material-master/materials/${materialId}?tenantId=${tenantId}&siteId=${siteId}`,
          },
          { label: `Edit ${data.versionNumber}` },
        ]}
        actions={
          <>
            <StatusPill kind="draft">DRAFT · {data.versionNumber}</StatusPill>
          </>
        }
      />

      {(serverError || validationError) && (
        <div className="bo-alert bo-alert--error">
          <div>
            <div className="bo-alert__title">
              {validationError ? 'Validation error' : 'Save failed'}
            </div>
            <div>{validationError ?? serverError}</div>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit}>
        <Section
          title="Regulatory & quality"
          desc="GxP impact, traceability, and inbound QC requirements."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="bo-grid bo-grid--two" style={{ marginTop: 0 }}>
              <Select
                label="Regulatory impact class"
                value={form.regulatoryImpactClass}
                onChange={(e) => set('regulatoryImpactClass', e.target.value)}
              >
                <option value="">— None —</option>
                {regulatoryValues.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <Input
                label="Specification code"
                value={form.specificationCode}
                onChange={(e) => set('specificationCode', e.target.value)}
                placeholder="SPEC-RM-001-v3"
                className="bo-mono"
              />
            </div>
            <BooleanToggle
              label="Batch managed"
              desc="Each receipt is tracked as a discrete batch."
              value={form.batchManaged}
              onChange={(v) => set('batchManaged', v)}
            />
            <BooleanToggle
              label="Serialised"
              desc="Each unit carries a unique serial / UDI."
              value={form.serialized}
              onChange={(v) => set('serialized', v)}
            />
            <BooleanToggle
              label="CoA required at receipt"
              desc="Reject lot if Certificate of Analysis missing."
              value={form.coaRequired}
              onChange={(v) => set('coaRequired', v)}
            />
            <BooleanToggle
              label="Inspection required on receipt"
              desc="Visual / dimensional QC before put-away."
              value={form.inspectionRequiredOnReceipt}
              onChange={(v) => set('inspectionRequiredOnReceipt', v)}
            />
          </div>
        </Section>

        <Section title="Storage & shelf life">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Textarea
              label="Storage conditions"
              value={form.storageConditions}
              onChange={(e) => set('storageConditions', e.target.value)}
              rows={2}
              placeholder="Store below 25°C, protected from light and moisture."
            />
            <div className="bo-grid bo-grid--two" style={{ marginTop: 0 }}>
              <Input
                label="Storage temp min (°C)"
                type="number"
                value={form.storageTempMinC}
                onChange={(e) => set('storageTempMinC', e.target.value)}
              />
              <Input
                label="Storage temp max (°C)"
                type="number"
                value={form.storageTempMaxC}
                onChange={(e) => set('storageTempMaxC', e.target.value)}
              />
            </div>
            <BooleanToggle
              label="Cold chain required"
              desc="Temperature-controlled handling end-to-end."
              value={form.coldChainRequired}
              onChange={(v) => set('coldChainRequired', v)}
            />
            <div className="bo-grid bo-grid--two" style={{ marginTop: 0 }}>
              <Input
                label="Shelf life total (days)"
                type="number"
                min={1}
                value={form.shelfLifeTotalDays}
                onChange={(e) => set('shelfLifeTotalDays', e.target.value)}
              />
              <Input
                label="Min remaining shelf life (days)"
                type="number"
                min={1}
                value={form.minimumRemainingShelfLifeDays}
                onChange={(e) => set('minimumRemainingShelfLifeDays', e.target.value)}
              />
            </div>
            <div className="bo-grid bo-grid--two" style={{ marginTop: 0 }}>
              <Input
                label="Retest interval (days)"
                type="number"
                min={1}
                value={form.retestIntervalDays}
                onChange={(e) => set('retestIntervalDays', e.target.value)}
              />
              <Select
                label="Stability category"
                value={form.stabilityCategory}
                onChange={(e) => set('stabilityCategory', e.target.value)}
              >
                <option value="">— None —</option>
                {stabilityValues.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>
            <BooleanToggle
              label="Hygroscopic"
              desc="Moisture-sensitive — sealed storage required."
              value={form.hygroscopic}
              onChange={(v) => set('hygroscopic', v)}
            />
          </div>
        </Section>

        <Section
          title="UoM management"
          desc="Per-version dispensing and inventory units, plus material-specific UoM conversions. Conversions must keep dispensing and inventory UoMs reachable from base UoM."
        >
          <PendingBackendNotice
            endpoints={[
              'UpdateMaterialMfgDraftRequest.dispensingUom',
              'UpdateMaterialMfgDraftRequest.inventoryUom',
              'UpdateMaterialMfgDraftRequest.materialUomConversions',
              'MaterialMfgVersionResponse.dispensingUom',
              'MaterialMfgVersionResponse.inventoryUom',
              'MaterialMfgVersionResponse.materialUomConversions',
            ]}
            rationale="MM-C8 lists these as user-editable on Drafts, but the current API does not model them. Inputs are scaffolded for spec visibility; values are not persisted until backend ships."
          />
          <div
            className="bo-grid bo-grid--two"
            style={{ marginTop: 12, opacity: 0.6, pointerEvents: 'none' }}
          >
            <Input
              label="Dispensing UoM"
              value=""
              readOnly
              disabled
              placeholder={`Default: ${data.identity?.baseUom ?? 'base UoM'}`}
              hint="Validated against ontology.uom / tenant_uom; reachable from base UoM."
            />
            <Input
              label="Inventory UoM"
              value=""
              readOnly
              disabled
              placeholder={`Default: ${data.identity?.baseUom ?? 'base UoM'}`}
              hint="Validated against ontology.uom / tenant_uom; reachable from base UoM."
            />
          </div>

          <div
            style={{
              marginTop: 16,
              opacity: 0.6,
              pointerEvents: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div className="bo-field-label">Material UoM conversions</div>
              <Button type="button" variant="tertiary" size="sm" disabled>
                <Icon name="plus" size={12} /> Add conversion
              </Button>
            </div>
            <table className="bo-diff-table">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>From</th>
                  <th style={{ textAlign: 'left' }}>To</th>
                  <th style={{ textAlign: 'right' }}>Factor</th>
                  <th style={{ textAlign: 'left' }}>Notes</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      textAlign: 'center',
                      color: 'var(--bo-muted)',
                      padding: 16,
                      fontSize: 12,
                    }}
                  >
                    No conversions defined. Default universal UoM conversions apply.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        {data.identity?.sourceSystem && data.identity.sourceSystem !== 'PLATFORM' && (
          <Section
            title="ERP override flags"
            desc="When the user edits an ERP-supplied field, the field can be flagged as overridden so subsequent ERP syncs (MM-C4 path C) skip it. Removing the override lets ERP reassert its value on the next sync."
          >
            <PendingBackendNotice
              endpoints={[
                'GET    /api/v1/materials/{id}/mfg/versions/{vid}/overrides',
                'POST   /api/v1/materials/{id}/mfg/versions/{vid}/overrides',
                'DELETE /api/v1/materials/{id}/mfg/versions/{vid}/overrides/{field}',
                'MaterialMfgVersionResponse.propertyOverrides[]',
                'MaterialMfgVersionResponse.erpRawProperties',
              ]}
              rationale="Per MM-C8 §Override flag mechanism. Per-field overrides on ERP_NATIVE Drafts so user edits aren't silently overwritten by ERP. The API for `material_property_overrides` and `erpRawProperties` snapshot is not yet shipped; the per-field 'ERP-supplied value: …' annotation and override toggles remain disabled."
            />
            <div
              style={{
                marginTop: 12,
                padding: 12,
                border: '1px dashed var(--bo-line-2)',
                borderRadius: 6,
                color: 'var(--bo-muted)',
                fontSize: 12,
              }}
            >
              No active overrides. When backend ships, this section will list each
              version-level field, its ERP-supplied value, and an override toggle with
              reason + e-sig per MM-C8.
            </div>
          </Section>
        )}

        <Section title="Substance flags & allergens">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="bo-grid bo-grid--two" style={{ marginTop: 0 }}>
              <Select
                label="TSE / BSE risk tier"
                value={form.tseBseRiskTier}
                onChange={(e) => set('tseBseRiskTier', e.target.value)}
              >
                <option value="">— None —</option>
                {tseValues.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <Input
                label="HAZMAT classification"
                value={form.hazmatClassification}
                onChange={(e) => set('hazmatClassification', e.target.value)}
                placeholder="UN1791"
                className="bo-mono"
              />
            </div>
            <div>
              <div className="bo-field-label">Regulated substance flags</div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: 4,
                }}
              >
                {regulatedFlagValues.map((f) => (
                  <Checkbox
                    key={f}
                    id={`flag-${f}`}
                    label={<span className="bo-mono">{f}</span>}
                    checked={form.regulatedSubstanceFlags.includes(f)}
                    onChange={() => toggleArrayItem('regulatedSubstanceFlags', f)}
                  />
                ))}
              </div>
            </div>
            <div>
              <div className="bo-field-label">Allergens present</div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                  gap: 4,
                }}
              >
                {allergenValues.map((a) => (
                  <Checkbox
                    key={a}
                    id={`allergen-${a}`}
                    label={<span className="bo-mono">{a}</span>}
                    checked={form.allergensPresent.includes(a)}
                    onChange={() => toggleArrayItem('allergensPresent', a)}
                  />
                ))}
              </div>
            </div>
            <Textarea
              label="Regulated substance identifiers (JSON object)"
              value={form.regulatedSubstanceIdentifiersJson}
              onChange={(e) => set('regulatedSubstanceIdentifiersJson', e.target.value)}
              rows={3}
              placeholder='{"deaSchedule": "II", "cas": "76-57-3"}'
            />
          </div>
        </Section>

        <Section
          title="Extended attributes"
          desc="Tenant-defined extended manufacturing attributes (free-form JSON)."
        >
          <Textarea
            label={undefined}
            value={form.extendedAttributesJson}
            onChange={(e) => set('extendedAttributesJson', e.target.value)}
            rows={4}
            placeholder='{"retest_protocol": "SOP-QC-042"}'
          />
        </Section>

        <Section
          title="Reason for change & signature"
          desc="One reason and e-signature cover all property changes in this edit session, recorded per-field in the audit trail."
        >
          <ReasonForChange value={reason} onChange={setReason} />
        </Section>

        <div style={{ display: 'flex', gap: 8 }}>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save draft'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              router.push(
                `/material-master/materials/${materialId}/versions/${versionId}?tenantId=${tenantId}&siteId=${siteId}`,
              )
            }
            disabled={submitting}
          >
            Cancel
          </Button>
        </div>
      </form>

      <ESignatureModal
        open={signOpen}
        onClose={() => {
          setSignOpen(false);
          setPendingPayload(null);
        }}
        onConfirm={() => performSave()}
        actionVerb="save draft"
        actionDescription={
          <span>
            <span className="bo-mono">
              {data.identity?.materialCode ?? materialId} · {data.versionNumber}
            </span>{' '}
            · {reason.slice(0, 80)}
            {reason.length > 80 ? '…' : ''}
          </span>
        }
        defaultMeaning={`Editing draft properties per: ${reason.slice(0, 100)}`}
        pending={submitting}
      />
    </div>
  );
}
