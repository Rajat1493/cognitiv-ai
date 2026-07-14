'use client';

import * as React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import SidePanel from './SidePanel';
import Button from './Button';
import { Input, Select, Textarea } from './Input';
import LifecycleStepper from './LifecycleStepper';
import Icon from './Icon';
import { DomainChip, BooleanToggle, SectionHeader } from './PanelPieces';
import {
  MATERIAL_TYPES,
  PHYSICAL_STATES,
  ORIGIN_CATEGORIES,
  type CreateMaterialRequest,
  type FieldMetadata,
  type MaterialDetailResponse,
  type MaterialMetaResponse,
} from '@/lib/types/material';
import { createMaterial, getPropertyMeta, resolveByKey } from '@/lib/api/materials';

const BASE_UOMS_FALLBACK = ['kg', 'g', 'mg', 'L', 'mL', 'EA', 'm', 'cm', 'pack', 'roll'];

const DOMAIN_OPTIONS = [
  { value: 'MFG', desc: 'Manufacturing — required', locked: true },
  { value: 'GMP', desc: 'Good Manufacturing Practice', locked: false },
  { value: 'LIMS', desc: 'Lab Information Management', locked: false },
  { value: 'LES', desc: 'Lab Execution', locked: false },
  { value: 'CMMS', desc: 'Maintenance Management', locked: false },
];

function findEnumValues(
  fields: FieldMetadata[] | undefined,
  fieldName: string,
  fallback: readonly string[],
): readonly string[] {
  const f = fields?.find((x) => x.field === fieldName);
  return f?.values && f.values.length > 0 ? f.values : fallback;
}

function findLabel(
  fields: FieldMetadata[] | undefined,
  fieldName: string,
  fallback: string,
): string {
  return fields?.find((x) => x.field === fieldName)?.label ?? fallback;
}

export default function CreateMaterialPanel({
  open,
  tenantId,
  siteId,
  existingCodes = [],
  onClose,
  onCreated,
}: {
  open: boolean;
  tenantId: string;
  siteId: string;
  existingCodes?: string[];
  onClose: () => void;
  onCreated: (m: MaterialDetailResponse) => void;
}) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<(typeof MATERIAL_TYPES)[number]>('GENERAL');
  const [baseUom, setBaseUom] = useState('');
  const [physicalState, setPhysicalState] = useState('');
  const [originCategory, setOriginCategory] = useState('');
  const [countryOfOrigin, setCountryOfOrigin] = useState('');
  const [identityExtended, setIdentityExtended] = useState('');
  const [domains, setDomains] = useState<string[]>(['MFG']);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Field metadata from /meta/properties drives dropdown options + labels.
  // The hardcoded constants in material.ts are the runtime fallback so a
  // backend hiccup never empties the form.
  const meta = useSWR<MaterialMetaResponse>('property-meta', () => getPropertyMeta(), {
    revalidateOnFocus: false,
  });
  const identityFields = meta.data?.identityFields;
  const materialTypeValues = findEnumValues(identityFields, 'materialType', MATERIAL_TYPES);
  const physicalStateValues = findEnumValues(identityFields, 'physicalState', PHYSICAL_STATES);
  const originCategoryValues = findEnumValues(identityFields, 'originCategory', ORIGIN_CATEGORIES);
  const baseUomValues = findEnumValues(identityFields, 'baseUom', BASE_UOMS_FALLBACK);
  const labels = useMemo(
    () => ({
      materialCode: findLabel(identityFields, 'materialCode', 'Material code'),
      name: findLabel(identityFields, 'name', 'Name'),
      materialType: findLabel(identityFields, 'materialType', 'Material type'),
      baseUom: findLabel(identityFields, 'baseUom', 'Base UoM'),
      physicalState: findLabel(identityFields, 'physicalState', 'Physical state'),
      originCategory: findLabel(identityFields, 'originCategory', 'Origin category'),
      countryOfOrigin: findLabel(identityFields, 'countryOfOrigin', 'Country of origin'),
    }),
    [identityFields],
  );

  // Debounced full-tenant dedupe via /materials/resolve. Backend matches
  // both materialCode and ERP sourceKey, so this surfaces collisions the
  // local existingCodes list (current page only) cannot see.
  const [existingMatch, setExistingMatch] = useState<MaterialDetailResponse | null>(null);
  const [resolving, setResolving] = useState(false);
  const codeFormatOk = !code || /^[A-Z0-9][A-Z0-9_-]{1,99}$/.test(code);
  const resolveAbort = useRef<AbortController | null>(null);
  useEffect(() => {
    const trimmed = code.trim();
    if (!open || !codeFormatOk || trimmed.length < 2) {
      resolveAbort.current?.abort();
      setExistingMatch(null);
      setResolving(false);
      return;
    }
    const ctl = new AbortController();
    resolveAbort.current?.abort();
    resolveAbort.current = ctl;
    setResolving(true);
    const t = setTimeout(async () => {
      try {
        const match = await resolveByKey({
          tenantId,
          siteId,
          key: trimmed,
          signal: ctl.signal,
        });
        if (!ctl.signal.aborted) {
          setExistingMatch(match);
          setResolving(false);
        }
      } catch {
        if (!ctl.signal.aborted) {
          setExistingMatch(null);
          setResolving(false);
        }
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [code, codeFormatOk, open, tenantId, siteId]);

  const mark = (k: string) => setTouched((t) => ({ ...t, [k]: true }));

  const codeDuplicateLocal = code && existingCodes.includes(code.trim());
  const codeDuplicateRemote = !!existingMatch;
  const codeError =
    (touched.code || code) && !code
      ? 'Required.'
      : codeDuplicateLocal || codeDuplicateRemote
        ? 'A material already exists with this code (or ERP key) in this tenant. Retired codes are not reusable.'
        : !codeFormatOk
          ? 'Use uppercase letters, digits, hyphens or underscores. 2–100 chars.'
          : '';
  const nameError = touched.name && !name.trim() ? 'Required.' : '';
  const baseUomError =
    touched.baseUom && !baseUom ? "Required. Pick from your tenant's allowed UoM list." : '';

  const identityExtendedError = (() => {
    if (!identityExtended.trim()) return '';
    try {
      const parsed = JSON.parse(identityExtended);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
        return 'Must be a JSON object.';
    } catch {
      return 'Must be a valid JSON object.';
    }
    return '';
  })();

  const canSave =
    code &&
    name.trim() &&
    baseUom &&
    !codeError &&
    !nameError &&
    !baseUomError &&
    !identityExtendedError &&
    !resolving;

  const toggleDomain = (d: string) => {
    if (d === 'MFG') return;
    setDomains((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  async function submit() {
    setTouched({ code: true, name: true, baseUom: true });
    if (!canSave) return;
    setServerError(null);
    setSubmitting(true);
    try {
      // MM-C1: source_type / source_system / source_key are system-managed and
      // must not be exposed in the manual-create form (AC §Identity). The
      // OpenAPI marks `sourceSystem` as optional, but the live Kotlin DTO
      // still has it as non-null and rejects omitted payloads (verified
      // against the live backend — see BACKEND_GAPS.md "P0 ·
      // sourceSystem runtime contract"). Inject 'PLATFORM' for APP_NATIVE
      // until the backend is fixed; the user never sees or chooses it.
      const payload: CreateMaterialRequest = {
        tenantId,
        siteId,
        materialCode: code.trim(),
        name: name.trim(),
        materialType: type,
        baseUom,
        sourceSystem: 'PLATFORM',
        ...(physicalState
          ? { physicalState: physicalState as CreateMaterialRequest['physicalState'] }
          : {}),
        ...(originCategory
          ? { originCategory: originCategory as CreateMaterialRequest['originCategory'] }
          : {}),
        ...(countryOfOrigin ? { countryOfOrigin } : {}),
        ...(identityExtended.trim()
          ? { identityExtended: JSON.parse(identityExtended) }
          : {}),
      };
      const created = await createMaterial(payload);
      onCreated(created);
    } catch (err: unknown) {
      const e = err as { response?: { data?: unknown }; message?: string };
      setServerError(
        typeof e.response?.data === 'string'
          ? e.response.data
          : JSON.stringify(e.response?.data ?? e.message ?? 'Unknown error'),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title="Create material"
      subtitle="For materials that ERP doesn't track yet (or won't ever). Lands in Draft for review."
      chips={
        <>
          <span className="bo-panel__chip bo-panel__chip--draft">Draft v1.0</span>
          <span className="bo-panel__chip bo-panel__chip--app">APP_NATIVE</span>
        </>
      }
      footer={
        <>
          <span className="bo-panel__footer-note">
            No e-signature required at Draft. E-sig kicks in at Effective promotion.
          </span>
          <div className="bo-panel__footer-actions">
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit} disabled={!canSave || submitting}>
              {submitting ? 'Saving…' : 'Save as Draft v1.0'}
            </Button>
          </div>
        </>
      }
    >
      <LifecycleStepper
        states={['Draft', 'Pending Approval', 'Effective']}
        currentIndex={0}
      />

      {serverError && (
        <div className="bo-alert bo-alert--error">
          <div>
            <div className="bo-alert__title">Failed to create material</div>
            <div>{serverError}</div>
          </div>
        </div>
      )}

      <section>
        <SectionHeader
          title="Identity"
          desc="The material's permanent identifying record. These attributes are stable across versions."
        />
        <div className="bo-grid bo-grid--identity">
          <Input
            label={`${labels.materialCode} *`}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onBlur={() => mark('code')}
            error={codeError || undefined}
            placeholder="e.g. CON-FLT-022"
            className="bo-mono"
            hint={!codeError ? 'Immutable after creation. Choose carefully.' : undefined}
          />
          <Input
            label={`${labels.name} *`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => mark('name')}
            error={nameError || undefined}
            placeholder="e.g. Sterile filter, 0.22 µm, 50 mm"
          />
        </div>

        {existingMatch && (
          <div className="bo-callout bo-callout--warning">
            <Icon name="lock" size={14} color="var(--bo-warning)" className="bo-callout__icon" />
            <div>
              <strong>This code matches an existing material in this tenant.</strong>{' '}
              <a
                href={`/material-master/materials/${existingMatch.id}?tenantId=${tenantId}&siteId=${siteId}`}
                style={{ textDecoration: 'underline' }}
              >
                Open “{existingMatch.name}” ({existingMatch.materialCode})
              </a>{' '}
              instead of creating a duplicate.
            </div>
          </div>
        )}

        <div className="bo-callout bo-callout--warning">
          <Icon name="lock" size={14} color="var(--bo-warning)" className="bo-callout__icon" />
          <div>
            <strong>Material code is immutable.</strong> Once saved, the code cannot be changed
            and cannot be reused — even if this material is later retired. A code in the wild
            must always resolve to one and only one material.
          </div>
        </div>

        <div className="bo-grid bo-grid--two">
          <Select
            label={labels.materialType}
            value={type}
            onChange={(e) => setType(e.target.value as (typeof MATERIAL_TYPES)[number])}
            hint="Defaults to GENERAL. Refine when known."
          >
            {materialTypeValues.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Select
            label={`${labels.baseUom} *`}
            value={baseUom}
            onChange={(e) => {
              setBaseUom(e.target.value);
              mark('baseUom');
            }}
            error={baseUomError || undefined}
          >
            <option value="">— Select —</option>
            {baseUomValues.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        </div>

        <div className="bo-grid bo-grid--two">
          <Select
            label={labels.physicalState}
            value={physicalState}
            onChange={(e) => setPhysicalState(e.target.value)}
            hint="Optional — physical form at ambient conditions."
          >
            <option value="">— None —</option>
            {physicalStateValues.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
          <Select
            label={labels.originCategory}
            value={originCategory}
            onChange={(e) => setOriginCategory(e.target.value)}
            hint="Optional — biological / chemical origin."
          >
            <option value="">— None —</option>
            {originCategoryValues.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        </div>

        <Input
          label={labels.countryOfOrigin}
          value={countryOfOrigin}
          onChange={(e) => setCountryOfOrigin(e.target.value.toUpperCase())}
          placeholder="ISO alpha-2, e.g. DE"
          maxLength={2}
          className="bo-mono"
        />
      </section>

      <section>
        <SectionHeader
          title="Domain flags"
          desc="Which platform domains will see this material. MFG is required for manufacturing materials."
        />
        <div className="bo-grid bo-grid--two bo-grid--tight">
          {DOMAIN_OPTIONS.map((d) => (
            <DomainChip
              key={d.value}
              value={d.value}
              desc={d.desc}
              locked={d.locked}
              on={domains.includes(d.value)}
              onClick={() => toggleDomain(d.value)}
            />
          ))}
        </div>
      </section>

      <section>
        <SectionHeader
          title="Identity extended (JSON)"
          desc="Tenant-defined free-form attributes captured at the identity layer."
        />
        <Textarea
          label={undefined}
          value={identityExtended}
          onChange={(e) => setIdentityExtended(e.target.value)}
          placeholder={'{ "pharmacopoeialGrade": "USP", "cas": "50-78-2" }'}
          rows={4}
          error={identityExtendedError || undefined}
        />
      </section>
    </SidePanel>
  );
}
