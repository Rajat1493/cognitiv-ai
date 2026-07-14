'use client';

import React, { useState } from 'react';
import EquipmentPanel from './EquipmentPanel';
import EquipmentButton from './EquipmentButton';
import { FormInput, FormTextarea, FormSelect, FormCheckbox, FormRow } from './FormFields';
import styles from './CustomPropertiesEditor.module.scss';

// ── Data‑type enum ──────────────────────────────────────────────────────────
const DATA_TYPES = [
  { value: 'string', label: 'String' },
  { value: 'integer', label: 'Integer' },
  { value: 'decimal', label: 'Decimal' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'date', label: 'Date' },
  { value: 'datetime', label: 'Datetime' },
  { value: 'enum_single', label: 'Enum (single)' },
  { value: 'live_tag_paths', label: 'Live Tag Paths' },
  { value: 'duration', label: 'Duration' },
];

// ── Standard categories ─────────────────────────────────────────────────────
const CATEGORY_OPTIONS = [
  { value: 'General', label: 'General' },
  { value: 'Identification', label: 'Identification' },
  { value: 'Maintenance', label: 'Maintenance' },
  { value: 'Calibration', label: 'Calibration' },
  { value: 'Compliance', label: 'Compliance' },
  { value: 'Operations', label: 'Operations' },
];

// ── Domain flags ────────────────────────────────────────────────────────────
const DOMAIN_FLAG_KEYS = ['manufacturing', 'mes', 'les', 'lims', 'cmms'] as const;

// ── Custom property shape matching API spec ────────────────────────────────
export interface CustomPropertyRow {
  id: string;
  property_code: string;
  display_name: string;
  description: string | null;
  data_type: string;
  category: string;
  is_required: boolean;
  operator_editable: boolean;
  domain_flags: Record<string, boolean>;
  default_value: string | null;
  validation_rules: Record<string, unknown> | null;
  display_order: number | null;
  is_active: boolean;
  is_system_property: boolean;
  version: number;
}

interface CustomPropertiesEditorProps {
  value: CustomPropertyRow[];
  onChange: (rows: CustomPropertyRow[]) => void;
  readOnly?: boolean;
}

// ── Empty row factory ───────────────────────────────────────────────────────
function createEmptyProperty(): CustomPropertyRow {
  return {
    id: crypto.randomUUID(),
    property_code: '',
    display_name: '',
    description: null,
    data_type: 'string',
    category: 'General',
    is_required: false,
    operator_editable: false,
    domain_flags: { manufacturing: true, mes: false, les: false, lims: false, cmms: false },
    default_value: null,
    validation_rules: null,
    display_order: null,
    is_active: true,
    is_system_property: false,
    version: 1,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// Validation Rules — data-type specific fields
// ═══════════════════════════════════════════════════════════════════════════════
function ValidationRulesFields({
  dataType,
  rules,
  onChange,
}: {
  dataType: string;
  rules: Record<string, unknown> | null;
  onChange: (r: Record<string, unknown> | null) => void;
}) {
  const get = (key: string) => (rules?.[key] as string) ?? '';
  const set = (key: string, val: string) => {
    const updated = { ...(rules ?? {}), [key]: val || undefined };
    // Remove keys with empty values
    Object.keys(updated).forEach((k) => { if (!updated[k] && updated[k] !== 0) delete updated[k]; });
    onChange(Object.keys(updated).length ? updated : null);
  };
  const setNum = (key: string, val: string) => {
    const updated = { ...(rules ?? {}), [key]: val ? Number(val) : undefined };
    Object.keys(updated).forEach((k) => { if (updated[k] === undefined) delete updated[k]; });
    onChange(Object.keys(updated).length ? updated : null);
  };

  // Helper for allowed_values (comma-separated list)
  const getAllowedValues = (): string => {
    const av = rules?.allowed_values;
    if (Array.isArray(av)) return av.join(', ');
    return '';
  };
  const setAllowedValues = (val: string) => {
    const list = val.split(',').map((s) => s.trim()).filter(Boolean);
    const updated: Record<string, unknown> = { ...(rules ?? {}), allowed_values: list.length ? list : undefined };
    Object.keys(updated).forEach((k) => { if (updated[k] === undefined) delete updated[k]; });
    onChange(Object.keys(updated).length ? updated : null);
  };

  switch (dataType) {
    case 'string':
      return (
        <>
          <p className={styles.sectionLabel}>Validation Rules</p>
          <FormInput id="vr-regex" label="Regex Pattern" placeholder="e.g. ^[A-Z]{3}-\d+$" value={get('regex')} onChange={(v) => set('regex', v)} />
          <FormInput id="vr-min-length" label="Min Length" placeholder="e.g. 1" value={get('min_length')} onChange={(v) => { if (/^\d*$/.test(v)) setNum('min_length', v); }} />
          <FormInput id="vr-max-length" label="Max Length" placeholder="e.g. 255" value={get('max_length')} onChange={(v) => { if (/^\d*$/.test(v)) setNum('max_length', v); }} />
        </>
      );
    case 'integer':
      return (
        <>
          <p className={styles.sectionLabel}>Validation Rules</p>
          <FormInput id="vr-min" label="Min" placeholder="e.g. 0" value={get('min')} onChange={(v) => { if (/^-?\d*$/.test(v)) setNum('min', v); }} />
          <FormInput id="vr-max" label="Max" placeholder="e.g. 1000" value={get('max')} onChange={(v) => { if (/^-?\d*$/.test(v)) setNum('max', v); }} />
        </>
      );
    case 'decimal':
      return (
        <>
          <p className={styles.sectionLabel}>Validation Rules</p>
          <FormInput id="vr-min" label="Min" placeholder="e.g. 0.0" value={get('min')} onChange={(v) => { if (/^-?\d*\.?\d*$/.test(v)) setNum('min', v); }} />
          <FormInput id="vr-max" label="Max" placeholder="e.g. 999.99" value={get('max')} onChange={(v) => { if (/^-?\d*\.?\d*$/.test(v)) setNum('max', v); }} />
          <FormInput id="vr-precision" label="Precision" placeholder="e.g. 10" value={get('precision')} onChange={(v) => { if (/^\d*$/.test(v)) setNum('precision', v); }} />
          <FormInput id="vr-scale" label="Scale" placeholder="e.g. 2" value={get('scale')} onChange={(v) => { if (/^\d*$/.test(v)) setNum('scale', v); }} />
        </>
      );
    case 'duration':
      return (
        <>
          <p className={styles.sectionLabel}>Validation Rules</p>
          <FormInput id="vr-min-minutes" label="Min Minutes" placeholder="e.g. 0" value={get('min_minutes')} onChange={(v) => { if (/^\d*$/.test(v)) setNum('min_minutes', v); }} />
          <FormInput id="vr-max-minutes" label="Max Minutes" placeholder="e.g. 525600" value={get('max_minutes')} onChange={(v) => { if (/^\d*$/.test(v)) setNum('max_minutes', v); }} />
        </>
      );
    case 'date':
      return (
        <>
          <p className={styles.sectionLabel}>Validation Rules</p>
          <FormInput id="vr-min-date" label="Min Date" placeholder="e.g. 2020-01-01" value={get('min_date')} onChange={(v) => set('min_date', v)} />
          <FormInput id="vr-max-date" label="Max Date" placeholder="e.g. 2099-12-31" value={get('max_date')} onChange={(v) => set('max_date', v)} />
        </>
      );
    case 'datetime':
      return (
        <>
          <p className={styles.sectionLabel}>Validation Rules</p>
          <FormInput id="vr-min-datetime" label="Min Datetime" placeholder="e.g. 2020-01-01T00:00:00Z" value={get('min_datetime')} onChange={(v) => set('min_datetime', v)} />
          <FormInput id="vr-max-datetime" label="Max Datetime" placeholder="e.g. 2099-12-31T23:59:59Z" value={get('max_datetime')} onChange={(v) => set('max_datetime', v)} />
        </>
      );
    case 'enum_single':
      return (
        <>
          <p className={styles.sectionLabel}>Validation Rules</p>
          <FormInput id="vr-allowed-values" label="Allowed Values (comma-separated)" required placeholder="e.g. Active, Inactive, Pending" value={getAllowedValues()} onChange={(v) => setAllowedValues(v)} />
        </>
      );
    case 'live_tag_paths':
      return (
        <>
          <p className={styles.sectionLabel}>Validation Rules</p>
          <FormInput id="vr-min-array" label="Min Array Length" placeholder="e.g. 1" value={get('min_array_length')} onChange={(v) => { if (/^\d*$/.test(v)) setNum('min_array_length', v); }} />
          <FormInput id="vr-max-array" label="Max Array Length" placeholder="e.g. 50" value={get('max_array_length')} onChange={(v) => { if (/^\d*$/.test(v)) setNum('max_array_length', v); }} />
          <FormInput id="vr-path-pattern" label="Path Pattern Regex" placeholder="e.g. ^/plant/.*" value={get('path_pattern_regex')} onChange={(v) => set('path_pattern_regex', v)} />
        </>
      );
    case 'boolean':
    default:
      return null;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// Modal Component
// ═══════════════════════════════════════════════════════════════════════════════
function PropertyModal({
  property,
  onSave,
  onCancel,
  open,
}: {
  property: CustomPropertyRow;
  onSave: (p: CustomPropertyRow) => void;
  onCancel: () => void;
  open: boolean;
}) {
  const [form, setForm] = useState<CustomPropertyRow>({ ...property });

  // Reset form when a different property is opened
  React.useEffect(() => {
    if (open) setForm({ ...property });
  }, [open, property]);

  const patch = (partial: Partial<CustomPropertyRow>) => setForm((f) => ({ ...f, ...partial }));
  const setDomainFlag = (key: string, val: boolean) =>
    setForm((f) => ({ ...f, domain_flags: { ...f.domain_flags, [key]: val } }));

  const atLeastOneDomain = Object.values(form.domain_flags).some(Boolean);

  const enumValid = form.data_type !== 'enum_single' ||
    (Array.isArray(form.validation_rules?.allowed_values) && (form.validation_rules!.allowed_values as string[]).length > 0);

  const canSave =
    form.property_code.trim() !== '' &&
    form.display_name.trim() !== '' &&
    atLeastOneDomain &&
    enumValid;

  return (
    <EquipmentPanel
      open={open}
      title={property.property_code ? 'Edit Property' : 'Add Property'}
      onClose={onCancel}
      footer={
        <>
          <EquipmentButton label="Cancel" onClick={onCancel} />
          <EquipmentButton
            label={property.property_code ? 'Save Changes' : 'Add Property'}
            onClick={() => onSave(form)}
            disabled={!canSave}
          />
        </>
      }
    >
      <div className={styles.panelBody}>
          <FormInput
            id="prop-code"
            label="Property Code"
            required
            placeholder="e.g. serial_number"
            value={form.property_code}
            onChange={(v) => patch({ property_code: v.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
            disabled={!!property.property_code}
          />

          <FormInput
            id="prop-display-name"
            label="Display Name"
            required
            placeholder="e.g. Serial Number"
            value={form.display_name}
            onChange={(v) => patch({ display_name: v })}
          />

          <FormTextarea
            id="prop-description"
            label="Description"
            placeholder="Optional description…"
            value={form.description ?? ''}
            onChange={(v) => patch({ description: v || null })}
            rows={2}
          />

          <FormSelect
            id="prop-data-type"
            label="Data Type"
            required
            value={form.data_type}
            onChange={(v) => patch({ data_type: v, validation_rules: null })}
            options={DATA_TYPES}
          />

          <FormSelect
            id="prop-category"
            label="Category"
            value={form.category}
            onChange={(v) => patch({ category: v })}
            options={CATEGORY_OPTIONS}
          />

          <FormInput
            id="prop-default-value"
            label="Default Value"
            placeholder="Optional"
            value={form.default_value ?? ''}
            onChange={(v) => patch({ default_value: v || null })}
          />

          <FormInput
            id="prop-display-order"
            label="Display Order"
            placeholder="Optional"
            value={form.display_order != null ? String(form.display_order) : ''}
            onChange={(v) => {
              if (/^\d*$/.test(v)) patch({ display_order: v ? parseInt(v, 10) : null });
            }}
          />

          <FormRow>
            <FormCheckbox id="prop-is-required" label="Required" checked={form.is_required} onChange={(c) => patch({ is_required: c })} />
            <FormCheckbox id="prop-operator-editable" label="Operator Editable" checked={form.operator_editable} onChange={(c) => patch({ operator_editable: c })} />
            <FormCheckbox id="prop-is-active" label="Active" checked={form.is_active} onChange={(c) => patch({ is_active: c })} />
          </FormRow>

          {/* Domain Flags */}
          <p className={styles.sectionLabel}>
            Domain Flags *
            {!atLeastOneDomain && <span className={styles.errorInline}> (at least one required)</span>}
          </p>
          <div className={styles.domainRow}>
            {DOMAIN_FLAG_KEYS.map((key) => (
              <FormCheckbox
                key={key}
                id={`prop-domain-${key}`}
                label={key.toUpperCase()}
                checked={!!form.domain_flags[key]}
                onChange={(c) => setDomainFlag(key, c)}
              />
            ))}
          </div>

          {/* ── Validation Rules (data-type specific) ── */}
          <ValidationRulesFields
            dataType={form.data_type}
            rules={form.validation_rules}
            onChange={(rules) => patch({ validation_rules: rules })}
          />
      </div>
    </EquipmentPanel>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════════════════════════════════════════
const CustomPropertiesEditor = ({ value, onChange, readOnly }: CustomPropertiesEditorProps) => {
  const [modalProperty, setModalProperty] = useState<CustomPropertyRow | null>(null);

  const handleSave = (saved: CustomPropertyRow) => {
    const exists = value.find((p) => p.id === saved.id);
    if (exists) {
      onChange(value.map((p) => (p.id === saved.id ? saved : p)));
    } else {
      onChange([...value, saved]);
    }
    setModalProperty(null);
  };

  const handleRemove = (id: string) => {
    onChange(value.filter((p) => p.id !== id));
  };

  return (
    <div className={styles.root}>
      {/* Add button */}
      {!readOnly && (
        <div className={styles.headerRow}>
          <button
            type="button"
            className={styles.addBtn}
            onClick={() => setModalProperty(createEmptyProperty())}
          >
            + Add Property
          </button>
        </div>
      )}

      {/* Property list */}
      {value.length > 0 ? (
        <div className={styles.tableWrapper}>
          <div className={styles.tableHeader}>
            <span>Property Code</span>
            <span>Display Name</span>
            <span>Type</span>
            <span>Category</span>
            <span>Required</span>
            <span>Active</span>
            <span />
          </div>
          {value.map((p) => (
            <div key={p.id} className={styles.row}>
              <span className={styles.cellCode}>{p.property_code}</span>
              <span className={styles.cellText}>{p.display_name}</span>
              <span className={styles.cellTag}>{p.data_type}</span>
              <span className={styles.cellText}>{p.category}</span>
              <span className={styles.cellBool}>{p.is_required ? '✓' : '—'}</span>
              <span className={styles.cellBool}>{p.is_active ? '✓' : '—'}</span>
              <span className={styles.cellActions}>
                {!readOnly && !p.is_system_property && (
                  <>
                    <button type="button" className={styles.editBtn} onClick={() => setModalProperty(p)}>Edit</button>
                    <button type="button" className={styles.removeBtn} onClick={() => handleRemove(p.id)}>✕</button>
                  </>
                )}
                {!readOnly && p.is_system_property && (
                  <span className={styles.systemBadge}>System</span>
                )}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.emptyBox}>
          <span>No custom properties defined</span>
        </div>
      )}

      {/* Right-side panel */}
      <PropertyModal
        property={modalProperty ?? createEmptyProperty()}
        onSave={handleSave}
        onCancel={() => setModalProperty(null)}
        open={!!modalProperty}
      />
    </div>
  );
};

export default CustomPropertiesEditor;
