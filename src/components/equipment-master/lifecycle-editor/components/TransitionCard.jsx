// =============================================================================
// TransitionCard — single transition card (Story #1B AC4).
// Has expiry / inputs / forms-launched collapsible sections + remove + diagram.
// =============================================================================
import React, { useMemo, useState } from 'react';
import TransitionMiniDiagram from './TransitionMiniDiagram.jsx';
import './TransitionCard.scss';

const INPUT_TYPES = ['string', 'integer', 'decimal', 'date', 'datetime', 'enum_single'];

export default function TransitionCard({
  transition,
  states,
  properties,
  formTemplates,
  onChange,
  onRemove,
  onCreateState,
  triggeredByForms = [],
  isFocused,
}) {
  const [expandedSection, setExpandedSection] = useState(null); // 'expiry' | 'inputs' | 'forms' | null
  const [fromInput, setFromInput] = useState('');

  const statesByCode = useMemo(() => {
    const m = {};
    states.forEach((s) => { m[s.state_code] = s; });
    return m;
  }, [states]);

  const update = (patch) => onChange({ ...transition, ...patch });
  const t = transition;

  const addFromState = (code) => {
    if (!code) return;
    if ((t.from_states || []).includes(code)) return;
    update({ from_states: [...(t.from_states || []), code] });
  };
  const removeFromState = (code) => update({ from_states: (t.from_states || []).filter((c) => c !== code) });

  // Autocomplete suggestions for the from-states field
  const fromSuggestions = useMemo(() => {
    if (!fromInput.trim()) return [];
    const q = fromInput.trim().toLowerCase();
    return states
      .filter((s) =>
        !(t.from_states || []).includes(s.state_code) &&
        (s.state_code.includes(q) || (s.display_name || '').toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [fromInput, states, t.from_states]);

  const showCreateOption = fromInput.trim() &&
    !states.some((s) => s.state_code === fromInput.trim()) &&
    /^[a-z][a-z0-9_]*$/.test(fromInput.trim());

  const durationProperties = properties.filter((p) => p.data_type === 'duration');

  // Expiry helpers
  const expiry = t.expiry || { enabled: false, duration_source: 'fixed', duration_value: null, duration_unit: 'minutes', property_code: null, expires_to: null };
  const setExpiry = (patch) => update({ expiry: { ...expiry, ...patch } });
  const expirySummary = !expiry.enabled ? null
    : expiry.duration_source === 'fixed'
      ? `⏱ Expires after ${expiry.duration_value ?? '?'} ${expiry.duration_unit || 'minutes'} → ${statesByCode[expiry.expires_to]?.display_name || expiry.expires_to || '?'}`
      : `⏱ Expires per ${expiry.property_code || '?'} → ${statesByCode[expiry.expires_to]?.display_name || expiry.expires_to || '?'}`;

  return (
    <article className={`lf-tcard ${isFocused ? 'is-focused' : ''}`} data-transition-name={t.name}>
      <header className="lf-tcard__head">
        <div className="lf-tcard__head-row">
          <input
            className="lf-tcard__name"
            value={t.name || ''}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="transition_name"
          />
          <button className="lf-tcard__remove lf-btn-reset" onClick={onRemove} aria-label="Remove transition">×</button>
        </div>
        <input
          className="lf-input lf-tcard__display-name"
          value={t.display_name || ''}
          onChange={(e) => update({ display_name: e.target.value })}
          placeholder="Display name"
        />
        <TransitionMiniDiagram
          fromStates={t.from_states}
          toState={t.to_state}
          statesByCode={statesByCode}
          expiry={t.expiry}
        />
        {expirySummary && <div className="lf-tcard__expiry-summary">{expirySummary}</div>}
      </header>

      <div className="lf-tcard__body">
        <div className="lf-tcard__row">
          <div className="lf-label">From states
            <div className="lf-tcard__chips">
              {(t.from_states || []).map((c) => (
                <span key={c} className={`lf-chip ${statesByCode[c] ? 'lf-chip--state' : 'lf-chip--broken'}`}>
                  {statesByCode[c]?.display_name || c}
                  <button className="lf-btn-reset" onClick={() => removeFromState(c)} aria-label={`Remove ${c}`}>×</button>
                </span>
              ))}
              <div className="lf-tcard__autocomplete">
                <input
                  className="lf-input"
                  placeholder="Add state…"
                  value={fromInput}
                  onChange={(e) => setFromInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && fromSuggestions[0]) {
                      addFromState(fromSuggestions[0].state_code); setFromInput('');
                    } else if (e.key === 'Enter' && showCreateOption) {
                      const code = fromInput.trim();
                      onCreateState?.(code); addFromState(code); setFromInput('');
                    }
                  }}
                />
                {(fromSuggestions.length > 0 || showCreateOption) && (
                  <ul className="lf-autocomplete">
                    {fromSuggestions.map((s) => (
                      <li key={s.state_code}>
                        <button className="lf-btn-reset" onClick={() => { addFromState(s.state_code); setFromInput(''); }}>
                          <span>{s.display_name}</span>
                          <code>{s.state_code}</code>
                        </button>
                      </li>
                    ))}
                    {showCreateOption && (
                      <li>
                        <button
                          className="lf-btn-reset lf-autocomplete__create"
                          onClick={() => {
                            const code = fromInput.trim();
                            onCreateState?.(code); addFromState(code); setFromInput('');
                          }}
                        >
                          + Create new state <code>{fromInput.trim()}</code>
                        </button>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <label className="lf-label">To state
            <select className="lf-select" value={t.to_state || ''} onChange={(e) => update({ to_state: e.target.value || null })}>
              <option value="">— select —</option>
              {states.filter((s) => !(t.from_states || []).includes(s.state_code)).map((s) => <option key={s.state_code} value={s.state_code}>{s.display_name || s.state_code}</option>)}
            </select>
          </label>
        </div>

        <label className="lf-checkbox">
          <input type="checkbox" checked={!!t.allowed_when_on_hold} onChange={(e) => update({ allowed_when_on_hold: e.target.checked })} />
          <span>Allowed when on hold</span>
        </label>

        {/* ---------- Expiry ---------- */}
        <CollapsibleSection
          title="Expiry"
          summary={expiry.enabled ? 'Enabled' : 'Off'}
          isOpen={expandedSection === 'expiry'}
          onToggle={() => setExpandedSection(expandedSection === 'expiry' ? null : 'expiry')}
        >
          <label className="lf-checkbox">
            <input type="checkbox" checked={!!expiry.enabled} onChange={(e) => setExpiry({ enabled: e.target.checked })} />
            <span>Equipment auto-transitions out of the to-state after a duration</span>
          </label>
          {expiry.enabled && (
            <>
              <div className="lf-radio-row">
                {['fixed', 'from_property'].map((src) => (
                  <label key={src} className="lf-radio">
                    <input type="radio" name={`exp-src-${t.name}`} checked={expiry.duration_source === src} onChange={() => setExpiry({ duration_source: src })} />
                    <span>{src === 'fixed' ? 'Fixed duration' : 'From property'}</span>
                  </label>
                ))}
              </div>
              <div className="lf-form-row">
                {expiry.duration_source === 'fixed' ? (
                  <label className="lf-label">Duration <span className="lf-required">*</span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input className="lf-input" type="number" min={1} required value={expiry.duration_value ?? ''} onChange={(e) => {
                        const raw = e.target.value === '' ? null : parseInt(e.target.value, 10);
                        const unit = expiry.duration_unit || 'minutes';
                        const multiplier = unit === 'days' ? 1440 : unit === 'hours' ? 60 : 1;
                        setExpiry({ duration_value: raw });
                      }} />
                      <select className="lf-select" value={expiry.duration_unit || 'minutes'} onChange={(e) => {
                        const unit = e.target.value;
                        const raw = expiry.duration_value;
                        const multiplier = unit === 'days' ? 1440 : unit === 'hours' ? 60 : 1;
                        setExpiry({ duration_unit: unit });
                      }} style={{ width: 'auto', minWidth: '100px' }}>
                        <option value="minutes">Minutes</option>
                        <option value="hours">Hours</option>
                        <option value="days">Days</option>
                      </select>
                    </div>
                  </label>
                ) : (
                  <label className="lf-label">Source property <span className="lf-required">*</span>
                    <select className="lf-select" required value={expiry.property_code || ''} onChange={(e) => setExpiry({ property_code: e.target.value || null })}>
                      <option value="">— select —</option>
                      {durationProperties.map((p) => <option key={p.property_code} value={p.property_code}>{p.display_name || p.property_code}</option>)}
                    </select>
                    {durationProperties.length === 0 && <small className="lf-help">No duration-typed properties exist yet.</small>}
                  </label>
                )}
                <label className="lf-label">Expires to <span className="lf-required">*</span>
                  <select className="lf-select" required value={expiry.expires_to || ''} onChange={(e) => setExpiry({ expires_to: e.target.value || null })}>
                    <option value="">— select —</option>
                    {states.map((s) => <option key={s.state_code} value={s.state_code}>{s.display_name || s.state_code}</option>)}
                  </select>
                </label>
              </div>
            </>
          )}
        </CollapsibleSection>

        {/* ---------- Inputs at execution ---------- */}
        <CollapsibleSection
          title="Inputs at execution"
          summary={`${(t.inputs_at_execution || []).length} input${(t.inputs_at_execution || []).length === 1 ? '' : 's'}`}
          isOpen={expandedSection === 'inputs'}
          onToggle={() => setExpandedSection(expandedSection === 'inputs' ? null : 'inputs')}
        >
          <p className="lf-help">
            Runtime-only execution values (e.g. a lot number entered at the moment of cleaning). These are <strong>NOT</strong> stored as equipment properties.
          </p>
          <ul className="lf-inputs-list">
            {(t.inputs_at_execution || []).map((inp, idx) => (
              <li key={idx} className="lf-inputs-list__row">
                <input
                  className="lf-input"
                  placeholder="input_name"
                  value={inp.name || ''}
                  onChange={(e) => update({ inputs_at_execution: t.inputs_at_execution.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) })}
                />
                <input
                  className="lf-input"
                  placeholder="Display name"
                  value={inp.display_name || ''}
                  onChange={(e) => update({ inputs_at_execution: t.inputs_at_execution.map((x, i) => i === idx ? { ...x, display_name: e.target.value } : x) })}
                />
                <select
                  className="lf-select"
                  value={inp.data_type || 'string'}
                  onChange={(e) => update({ inputs_at_execution: t.inputs_at_execution.map((x, i) => i === idx ? { ...x, data_type: e.target.value, allowed_values: e.target.value === 'enum_single' ? (x.allowed_values || []) : null } : x) })}
                >
                  {INPUT_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
                </select>
                <label className="lf-checkbox">
                  <input type="checkbox" checked={!!inp.required} onChange={(e) => update({ inputs_at_execution: t.inputs_at_execution.map((x, i) => i === idx ? { ...x, required: e.target.checked } : x) })} />
                  <span>Required</span>
                </label>
                <button className="lf-btn-reset lf-icon-btn" onClick={() => update({ inputs_at_execution: t.inputs_at_execution.filter((_, i) => i !== idx) })} aria-label="Remove input">×</button>
                {inp.data_type === 'enum_single' && (
                  <div className="lf-inputs-list__allowed-values">
                    <label className="lf-label">Allowed values
                      <input
                        className="lf-input"
                        placeholder="Comma-separated values"
                        value={(inp.allowed_values || []).join(', ')}
                        onChange={(e) => update({ inputs_at_execution: t.inputs_at_execution.map((x, i) => i === idx ? { ...x, allowed_values: e.target.value.split(',').map((v) => v.trim()).filter(Boolean) } : x) })}
                      />
                    </label>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <button className="lf-btn lf-btn--ghost lf-btn--sm" type="button" onClick={() => update({ inputs_at_execution: [...(t.inputs_at_execution || []), { name: '', display_name: '', data_type: 'string', required: false, allowed_values: null }] })}>+ Add input</button>
        </CollapsibleSection>

        {/* ---------- Forms launched on execution ---------- */}
        <CollapsibleSection
          title="Forms launched on execution"
          summary={`${(t.launches_forms_on_execution || []).length} form${(t.launches_forms_on_execution || []).length === 1 ? '' : 's'}`}
          isOpen={expandedSection === 'forms'}
          onToggle={() => setExpandedSection(expandedSection === 'forms' ? null : 'forms')}
        >
          {(formTemplates?.length ?? 0) === 0 ? (
            <p className="lf-help lf-help--empty">No form templates available yet.</p>
          ) : (
            <ul className="lf-forms-list">
              {(t.launches_forms_on_execution || []).map((f, idx) => (
                <li key={idx} className="lf-forms-list__row">
                  <select
                    className="lf-select"
                    value={f.form_template_id || ''}
                    onChange={(e) => update({ launches_forms_on_execution: t.launches_forms_on_execution.map((x, i) => i === idx ? { ...x, form_template_id: e.target.value } : x) })}
                  >
                    <option value="">— select form —</option>
                    {formTemplates.map((ft) => <option key={ft.id} value={ft.id}>{ft.name}</option>)}
                  </select>
                  <div className="lf-radio-row lf-radio-row--compact">
                    {['pre_commit', 'post_commit'].map((tm) => (
                      <label key={tm} className="lf-radio">
                        <input type="radio" name={`form-${t.name}-${idx}`} checked={f.timing === tm} onChange={() => update({ launches_forms_on_execution: t.launches_forms_on_execution.map((x, i) => i === idx ? { ...x, timing: tm } : x) })} />
                        <span>{tm}</span>
                      </label>
                    ))}
                  </div>
                  <label className="lf-checkbox">
                    <input type="checkbox" checked={!!f.required} onChange={(e) => update({ launches_forms_on_execution: t.launches_forms_on_execution.map((x, i) => i === idx ? { ...x, required: e.target.checked } : x) })} />
                    <span>Required</span>
                  </label>
                  <button className="lf-btn-reset lf-icon-btn" onClick={() => update({ launches_forms_on_execution: t.launches_forms_on_execution.filter((_, i) => i !== idx) })} aria-label="Remove form">×</button>
                </li>
              ))}
              <li className="lf-help">
                <em>pre_commit:</em> form must complete before the state changes. <em>post_commit:</em> state changes immediately; form is launched as a follow-up requirement.
              </li>
            </ul>
          )}
          {(formTemplates?.length ?? 0) > 0 && (
            <button className="lf-btn lf-btn--ghost lf-btn--sm" type="button" onClick={() => update({ launches_forms_on_execution: [...(t.launches_forms_on_execution || []), { form_template_id: '', timing: 'pre_commit', required: false }] })}>+ Add form launch</button>
          )}
        </CollapsibleSection>

        {/* ---------- Triggered by forms (read-only) ---------- */}
        <div className="lf-tcard__triggered">
          <span className="lf-tcard__triggered-label">Triggered by forms:</span>
          {triggeredByForms.length === 0
            ? <em className="lf-tcard__triggered-empty">No forms currently trigger this transition</em>
            : triggeredByForms.map((f) => <span key={f.id} className="lf-chip">{f.name}</span>)}
        </div>
      </div>
    </article>
  );
}

function CollapsibleSection({ title, summary, isOpen, onToggle, children }) {
  return (
    <section className={`lf-csec ${isOpen ? 'is-open' : ''}`}>
      <button className="lf-csec__head lf-btn-reset" onClick={onToggle} aria-expanded={isOpen}>
        <span className={`lf-csec__caret ${isOpen ? 'is-open' : ''}`}>▾</span>
        <span className="lf-csec__title">{title}</span>
        <span className="lf-csec__summary">{summary}</span>
      </button>
      {isOpen && <div className="lf-csec__body">{children}</div>}
    </section>
  );
}
