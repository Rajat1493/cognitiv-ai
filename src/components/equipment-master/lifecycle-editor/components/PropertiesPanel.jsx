// =============================================================================
// PropertiesPanel — Story #1B AC3.
// =============================================================================
import React, { useMemo, useState } from 'react';
import './PropertiesPanel.scss';

const CODE_REGEX = /^[a-z][a-z0-9_]*$/;

const DATA_TYPES = [
  { value: 'string',      label: 'String' },
  { value: 'integer',     label: 'Integer' },
  { value: 'decimal',     label: 'Decimal' },
  { value: 'boolean',     label: 'Boolean' },
  { value: 'date',        label: 'Date' },
  { value: 'datetime',    label: 'Date & time' },
  { value: 'enum_single', label: 'Enum (single select)' },
];

function defaultRulesFor(type) {
  switch (type) {
    case 'string':      return { regex: '', min_length: null, max_length: null };
    case 'integer':     return { min: null, max: null };
    case 'decimal':     return { min: null, max: null, precision: null, scale: null };
    case 'duration':    return { min_minutes: null, max_minutes: null };
    case 'date':
    case 'datetime':    return { min: '', max: '' };
    case 'enum_single': return { allowed_values: [] };
    default: return null;
  }
}

export default function PropertiesPanel({ properties, transitions, onChange, focusTarget, onJumpTransition }) {
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [removeWarning, setRemoveWarning] = useState(null); // property_code with active warning

  const refsByCode = useMemo(() => {
    const m = new Map();
    properties.forEach((p) => m.set(p.property_code, []));
    transitions.forEach((t) => {
      const pc = t.expiry?.enabled && t.expiry.property_code;
      if (pc && m.has(pc)) m.get(pc).push({ name: t.name, role: 'expiry' });
    });
    return m;
  }, [properties, transitions]);

  const addProperty = (newProp) => {
    onChange([...properties, newProp]);
    setAddModalOpen(false);
    setExpandedIdx(properties.length);
  };

  const update = (idx, patch) => onChange(properties.map((p, i) => (i === idx ? { ...p, ...patch } : p)));

  const changeType = (idx, type) => {
    update(idx, { data_type: type, default_value: null, validation_rules: defaultRulesFor(type) });
  };

  const remove = (idx) => {
    const refs = refsByCode.get(properties[idx].property_code) || [];
    if (refs.length > 0) {
      setRemoveWarning(properties[idx].property_code);
      return;
    }
    setRemoveWarning(null);
    onChange(properties.filter((_, i) => i !== idx));
    if (expandedIdx === idx) setExpandedIdx(null);
  };

  return (
    <section className="lf-panel lf-props">
      <div className="lf-panel__head">
        <div>
          <h2 className="lf-panel__title">Equipment Properties</h2>
          <p className="lf-panel__sub">Stored fields on every instance of this equipment class.</p>
        </div>
        <span className="lf-panel__count">{properties.length}</span>
      </div>

      <ul className="lf-props__list">
        {properties.map((p, i) => {
          const refs = refsByCode.get(p.property_code) || [];
          const expanded = expandedIdx === i;
          const focused = focusTarget === p.property_code;
          return (
            <li key={p.property_code + i} className={`lf-prop-row ${expanded ? 'is-expanded' : ''} ${focused ? 'is-focused' : ''}`} data-property-code={p.property_code}>
              <button
                className="lf-prop-row__head lf-btn-reset"
                onClick={() => setExpandedIdx(expanded ? null : i)}
                aria-expanded={expanded}
              >
                <span className={`lf-prop-row__caret ${expanded ? 'is-open' : ''}`}>▾</span>
                <div className="lf-prop-row__codes">
                  <span className="lf-prop-row__name">{p.display_name || p.property_code}</span>
                  <code className="lf-prop-row__code">{p.property_code}</code>
                </div>
                <span
                  className="lf-prop-row__remove"
                  role="button"
                  tabIndex={0}
                  onClick={(e) => { e.stopPropagation(); remove(i); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); remove(i); } }}
                  title={refs.length > 0 ? `Cannot remove — referenced by transition "${refs[0].name}".` : 'Remove'}
                >×</span>
              </button>

              {removeWarning === p.property_code && refs.length > 0 && (
                <div className="lf-prop-row__warning">
                  <span>Cannot remove <strong>{p.property_code}</strong> — referenced by transition{refs.length > 1 ? 's' : ''}: </span>
                  {refs.map((ref, j) => (
                    <React.Fragment key={ref.name}>
                      {j > 0 && ', '}
                      <button
                        className="lf-btn-reset lf-prop-row__warning-link"
                        onClick={() => { setRemoveWarning(null); onJumpTransition?.(ref.name); }}
                      >{ref.name}</button>
                    </React.Fragment>
                  ))}
                  <span> for {refs.map((r) => r.role).filter((v, i, a) => a.indexOf(v) === i).join(', ')}. Remove that reference first.</span>
                  <button className="lf-btn-reset lf-prop-row__warning-dismiss" onClick={() => setRemoveWarning(null)} aria-label="Dismiss">×</button>
                </div>
              )}

              {expanded && (
                <div className="lf-prop-row__body">
                  <div className="lf-prop-row__pills">
                    <span className="lf-prop-row__type-pill">{p.data_type}</span>
                    {p.is_required && <span className="lf-chip lf-chip--required">Required</span>}
                    {p.operator_editable && <span className="lf-chip">Operator-editable</span>}
                  </div>

                  <div className="lf-form-row">
                    <label className="lf-label">Display name
                      <input className="lf-input" value={p.display_name || ''} onChange={(e) => update(i, { display_name: e.target.value })} />
                    </label>
                    <label className="lf-label">Data type
                      <select className="lf-select" value={p.data_type} onChange={(e) => changeType(i, e.target.value)}>
                        {DATA_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </label>
                  </div>

                  <label className="lf-label">Description
                    <textarea className="lf-textarea" rows={2} value={p.description || ''} onChange={(e) => update(i, { description: e.target.value })} />
                  </label>

                  <div className="lf-form-row">
                    <label className="lf-checkbox">
                      <input type="checkbox" checked={!!p.is_required} onChange={(e) => update(i, { is_required: e.target.checked })} />
                      <span>Required</span>
                    </label>
                    <label className="lf-checkbox">
                      <input type="checkbox" checked={!!p.operator_editable} onChange={(e) => update(i, { operator_editable: e.target.checked })} />
                      <span>Operator-editable</span>
                    </label>
                  </div>

                  <DefaultValueField property={p} onChange={(v) => update(i, { default_value: v })} />

                  {p.data_type !== 'boolean' && (
                    <ValidationRules property={p} onChange={(rules) => update(i, { validation_rules: rules })} />
                  )}
                </div>
              )}
            </li>
          );
        })}
        {properties.length === 0 && <li className="lf-prop-row__empty">No properties yet.</li>}
      </ul>

      <div className="lf-props__add">
        <button className="lf-btn lf-btn--secondary" onClick={() => setAddModalOpen(true)} type="button">+ Add property</button>
      </div>

      {addModalOpen && (
        <AddPropertyModal
          existingCodes={properties.map((p) => p.property_code)}
          onAdd={addProperty}
          onCancel={() => setAddModalOpen(false)}
        />
      )}
    </section>
  );
}

function AddPropertyModal({ existingCodes, onAdd, onCancel }) {
  const [code, setCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [dataType, setDataType] = useState('string');
  const [isRequired, setIsRequired] = useState(false);
  const [operatorEditable, setOperatorEditable] = useState(true);
  const [defaultValue, setDefaultValue] = useState(null);
  const [errors, setErrors] = useState({});

  const handleCodeChange = (val) => {
    setCode(val);
    if (!displayName || displayName === code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())) {
      setDisplayName(val.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
    }
  };

  const validate = () => {
    const errs = {};
    if (!code.trim()) errs.code = 'Property code is required.';
    else if (!CODE_REGEX.test(code.trim())) errs.code = 'Use snake_case, e.g. "lot_number".';
    else if (existingCodes.includes(code.trim())) errs.code = 'Property code already exists.';
    if (!displayName.trim()) errs.displayName = 'Display name is required.';
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    const prop = {
      property_code: code.trim(),
      display_name: displayName.trim(),
      data_type: dataType,
      is_required: isRequired,
      operator_editable: operatorEditable,
      default_value: defaultValue,
    };
    if (description.trim()) prop.description = description.trim();
    const rules = defaultRulesFor(dataType);
    if (rules && Object.values(rules).some((v) => v != null && v !== '' && !(Array.isArray(v) && v.length === 0))) {
      prop.validation_rules = rules;
    }
    onAdd(prop);
  };

  return (
    <>
      <div className="lf-panel-backdrop" onClick={onCancel} />
      <aside className="lf-slide-panel is-open" role="dialog" aria-label="Add Property">
        <header className="lf-slide-panel__head">
          <h3>Add Property</h3>
          <button className="lf-btn-reset lf-slide-panel__close" onClick={onCancel} aria-label="Close">×</button>
        </header>
        <form className="lf-slide-panel__body" onSubmit={handleSubmit}>
          <label className="lf-label">Property code <span className="lf-required">*</span>
            <input className="lf-input" value={code} onChange={(e) => handleCodeChange(e.target.value)} placeholder="e.g. lot_number" />
            {errors.code && <span className="lf-field-error">{errors.code}</span>}
          </label>
          <label className="lf-label">Display name <span className="lf-required">*</span>
            <input className="lf-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Lot Number" />
            {errors.displayName && <span className="lf-field-error">{errors.displayName}</span>}
          </label>
          <label className="lf-label">Description
            <textarea className="lf-textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" />
          </label>
          <label className="lf-label">Data type
            <select className="lf-select" value={dataType} onChange={(e) => { setDataType(e.target.value); setDefaultValue(null); }}>
              {DATA_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <div className="lf-form-row">
            <label className="lf-checkbox">
              <input type="checkbox" checked={isRequired} onChange={(e) => setIsRequired(e.target.checked)} />
              <span>Required</span>
            </label>
            <label className="lf-checkbox">
              <input type="checkbox" checked={operatorEditable} onChange={(e) => setOperatorEditable(e.target.checked)} />
              <span>Operator-editable</span>
            </label>
          </div>
          <AddModalDefaultValue dataType={dataType} value={defaultValue} onChange={setDefaultValue} />
          <div className="lf-slide-panel__actions">
            <button type="button" className="lf-btn lf-btn--ghost" onClick={onCancel}>Cancel</button>
            <button type="submit" className="lf-btn lf-btn--primary">Add Property</button>
          </div>
        </form>
      </aside>
    </>
  );
}

function DefaultValueField({ property, onChange }) {
  const v = property.default_value;
  const set = onChange;
  switch (property.data_type) {
    case 'string':
      return (
        <label className="lf-label">Default value
          <input className="lf-input" value={v ?? ''} onChange={(e) => set(e.target.value || null)} />
        </label>
      );
    case 'integer':
      return (
        <label className="lf-label">Default value
          <input className="lf-input" type="number" step={1} value={v ?? ''} onChange={(e) => set(e.target.value === '' ? null : parseInt(e.target.value, 10))} />
        </label>
      );
    case 'decimal':
      return (
        <label className="lf-label">Default value
          <input className="lf-input" type="number" step="any" value={v ?? ''} onChange={(e) => set(e.target.value === '' ? null : parseFloat(e.target.value))} />
        </label>
      );
    case 'boolean':
      return (
        <label className="lf-checkbox">
          <input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} />
          <span>Default value: {v ? 'True' : 'False'}</span>
        </label>
      );
    case 'duration':
      return (
        <label className="lf-label">Default value (minutes)
          <input className="lf-input" type="number" min={0} value={v ?? ''} onChange={(e) => set(e.target.value === '' ? null : parseInt(e.target.value, 10))} />
        </label>
      );
    case 'date':
      return (
        <label className="lf-label">Default value
          <input className="lf-input" type="date" value={v ?? ''} onChange={(e) => set(e.target.value || null)} />
        </label>
      );
    case 'datetime':
      return (
        <label className="lf-label">Default value
          <input className="lf-input" type="datetime-local" value={v ?? ''} onChange={(e) => set(e.target.value || null)} />
        </label>
      );
    case 'enum_single': {
      const allowed = property.validation_rules?.allowed_values || [];
      return (
        <label className="lf-label">Default value
          <select className="lf-select" value={v ?? ''} onChange={(e) => set(e.target.value || null)}>
            <option value="">— none —</option>
            {allowed.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
      );
    }
    default: return null;
  }
}

function ValidationRules({ property, onChange }) {
  const r = property.validation_rules || {};
  const set = (patch) => onChange({ ...r, ...patch });

  const renderRules = () => {
    switch (property.data_type) {
      case 'string':
        return (
          <>
            <label className="lf-label">Regex
              <input className="lf-input" value={r.regex || ''} onChange={(e) => set({ regex: e.target.value || null })} placeholder="^[A-Z]{3}-\d+$" />
            </label>
            <label className="lf-label">Min length
              <input className="lf-input" type="number" min={0} value={r.min_length ?? ''} onChange={(e) => set({ min_length: e.target.value === '' ? null : parseInt(e.target.value, 10) })} />
            </label>
            <label className="lf-label">Max length
              <input className="lf-input" type="number" min={0} value={r.max_length ?? ''} onChange={(e) => set({ max_length: e.target.value === '' ? null : parseInt(e.target.value, 10) })} />
            </label>
          </>
        );
      case 'integer':
        return (
          <>
            <label className="lf-label">Min
              <input className="lf-input" type="number" step={1} value={r.min ?? ''} onChange={(e) => set({ min: e.target.value === '' ? null : parseInt(e.target.value, 10) })} />
            </label>
            <label className="lf-label">Max
              <input className="lf-input" type="number" step={1} value={r.max ?? ''} onChange={(e) => set({ max: e.target.value === '' ? null : parseInt(e.target.value, 10) })} />
            </label>
          </>
        );
      case 'decimal':
        return (
          <>
            <label className="lf-label">Min
              <input className="lf-input" type="number" step="any" value={r.min ?? ''} onChange={(e) => set({ min: e.target.value === '' ? null : parseFloat(e.target.value) })} />
            </label>
            <label className="lf-label">Max
              <input className="lf-input" type="number" step="any" value={r.max ?? ''} onChange={(e) => set({ max: e.target.value === '' ? null : parseFloat(e.target.value) })} />
            </label>
            <label className="lf-label">Precision
              <input className="lf-input" type="number" min={1} value={r.precision ?? ''} onChange={(e) => set({ precision: e.target.value === '' ? null : parseInt(e.target.value, 10) })} />
            </label>
            <label className="lf-label">Scale
              <input className="lf-input" type="number" min={0} value={r.scale ?? ''} onChange={(e) => set({ scale: e.target.value === '' ? null : parseInt(e.target.value, 10) })} />
            </label>
          </>
        );
      case 'duration':
        return (
          <>
            <label className="lf-label">Min minutes
              <input className="lf-input" type="number" min={0} value={r.min_minutes ?? ''} onChange={(e) => set({ min_minutes: e.target.value === '' ? null : parseInt(e.target.value, 10) })} />
            </label>
            <label className="lf-label">Max minutes
              <input className="lf-input" type="number" min={0} value={r.max_minutes ?? ''} onChange={(e) => set({ max_minutes: e.target.value === '' ? null : parseInt(e.target.value, 10) })} />
            </label>
          </>
        );
      case 'date':
        return (
          <>
            <label className="lf-label">Min date
              <input className="lf-input" type="date" value={r.min ?? ''} onChange={(e) => set({ min: e.target.value || null })} />
            </label>
            <label className="lf-label">Max date
              <input className="lf-input" type="date" value={r.max ?? ''} onChange={(e) => set({ max: e.target.value || null })} />
            </label>
          </>
        );
      case 'datetime':
        return (
          <>
            <label className="lf-label">Min date &amp; time
              <input className="lf-input" type="datetime-local" value={r.min ?? ''} onChange={(e) => set({ min: e.target.value || null })} />
            </label>
            <label className="lf-label">Max date &amp; time
              <input className="lf-input" type="datetime-local" value={r.max ?? ''} onChange={(e) => set({ max: e.target.value || null })} />
            </label>
          </>
        );
      case 'enum_single':
        return <EnumValuesEditor values={r.allowed_values || []} onChange={(arr) => set({ allowed_values: arr })} />;
      default: return null;
    }
  };

  return (
    <fieldset className="lf-fieldset">
      <legend>Validation rules</legend>
      <div className="lf-form-row">{renderRules()}</div>
    </fieldset>
  );
}

function EnumValuesEditor({ values, onChange }) {
  const [draft, setDraft] = useState('');
  return (
    <div className="lf-enum-editor">
      <div className="lf-enum-editor__list">
        {values.map((v, i) => (
          <span key={i} className="lf-chip lf-chip--state">
            {v}
            <button className="lf-btn-reset" onClick={() => onChange(values.filter((_, j) => j !== i))} aria-label={`Remove ${v}`}>×</button>
          </span>
        ))}
        {values.length === 0 && <em className="lf-enum-editor__empty">Add at least one allowed value.</em>}
      </div>
      <div className="lf-enum-editor__add">
        <input
          className="lf-input"
          placeholder="Add value"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && draft.trim()) {
              onChange([...values, draft.trim()]);
              setDraft('');
            }
          }}
        />
      </div>
    </div>
  );
}

function AddModalDefaultValue({ dataType, value, onChange }) {
  switch (dataType) {
    case 'string':
      return (
        <label className="lf-label">Default value <span className="lf-optional">(optional)</span>
          <input className="lf-input" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} placeholder="e.g. N/A" />
        </label>
      );
    case 'integer':
      return (
        <label className="lf-label">Default value <span className="lf-optional">(optional)</span>
          <input className="lf-input" type="number" step={1} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : parseInt(e.target.value, 10))} />
        </label>
      );
    case 'decimal':
      return (
        <label className="lf-label">Default value <span className="lf-optional">(optional)</span>
          <input className="lf-input" type="number" step="any" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : parseFloat(e.target.value))} />
        </label>
      );
    case 'boolean':
      return (
        <label className="lf-checkbox">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span>Default value: {value ? 'True' : 'False'} <span className="lf-optional">(optional)</span></span>
        </label>
      );
    case 'duration':
      return (
        <label className="lf-label">Default value (minutes) <span className="lf-optional">(optional)</span>
          <input className="lf-input" type="number" min={0} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : parseInt(e.target.value, 10))} />
        </label>
      );
    case 'date':
      return (
        <label className="lf-label">Default value <span className="lf-optional">(optional)</span>
          <input className="lf-input" type="date" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} />
        </label>
      );
    case 'datetime':
      return (
        <label className="lf-label">Default value <span className="lf-optional">(optional)</span>
          <input className="lf-input" type="datetime-local" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} />
        </label>
      );
    case 'enum_single':
      return (
        <label className="lf-label">Default value <span className="lf-optional">(optional)</span>
          <input className="lf-input" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} placeholder="Must match an allowed value" />
        </label>
      );
    default:
      return null;
  }
}
