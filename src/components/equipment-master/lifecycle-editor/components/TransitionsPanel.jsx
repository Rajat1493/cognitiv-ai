// =============================================================================
// TransitionsPanel — list of TransitionCards (Story #1B AC4 shell).
// =============================================================================
import React, { useState } from 'react';
import TransitionCard from './TransitionCard.jsx';
import './TransitionsPanel.scss';

const CODE_REGEX = /^[a-z][a-z0-9_]*$/;

export default function TransitionsPanel({
  transitions, states, properties, formTemplates,
  onChange, onCreateState, focusTarget,
}) {
  const [addModalOpen, setAddModalOpen] = useState(false);

  const addTransition = (newTransition) => {
    onChange([...transitions, newTransition]);
    setAddModalOpen(false);
  };

  const updateAt = (idx, next) => onChange(transitions.map((t, i) => i === idx ? next : t));
  const removeAt = (idx) => onChange(transitions.filter((_, i) => i !== idx));

  return (
    <section className="lf-panel lf-tpanel">
      <div className="lf-panel__head">
        <div>
          <h2 className="lf-panel__title">Transitions</h2>
          <p className="lf-panel__sub">How equipment moves between states. Configure expiry, runtime inputs, or launched forms per transition.</p>
        </div>
        <span className="lf-panel__count">{transitions.length}</span>
      </div>

      <div className="lf-tpanel__list">
        {transitions.length === 0
          ? <div className="lf-tpanel__empty">No transitions yet.</div>
          : transitions.map((t, i) => (
              <TransitionCard
                key={t.name + i}
                transition={t}
                states={states}
                properties={properties}
                formTemplates={formTemplates}
                onChange={(next) => updateAt(i, next)}
                onRemove={() => removeAt(i)}
                onCreateState={onCreateState}
                isFocused={focusTarget === t.name}
              />
            ))}
      </div>

      <div className="lf-tpanel__add">
        <button className="lf-btn lf-btn--secondary" onClick={() => setAddModalOpen(true)} type="button">+ Add transition</button>
      </div>

      {addModalOpen && (
        <AddTransitionModal
          existingNames={transitions.map((t) => t.name)}
          states={states}
          onAdd={addTransition}
          onCancel={() => setAddModalOpen(false)}
        />
      )}
    </section>
  );
}

function AddTransitionModal({ existingNames, states, onAdd, onCancel }) {
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [fromStates, setFromStates] = useState([]);
  const [toState, setToState] = useState('');
  const [allowedWhenOnHold, setAllowedWhenOnHold] = useState(false);
  const [errors, setErrors] = useState({});

  const handleNameChange = (val) => {
    setName(val);
    if (!displayName || displayName === name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())) {
      setDisplayName(val.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
    }
  };

  const toggleFromState = (stateCode) => {
    setFromStates((prev) =>
      prev.includes(stateCode) ? prev.filter((s) => s !== stateCode) : [...prev, stateCode],
    );
  };

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Transition name is required.';
    else if (!CODE_REGEX.test(name.trim())) errs.name = 'Use snake_case, e.g. "start_clean".';
    else if (existingNames.includes(name.trim())) errs.name = 'Transition name already exists.';
    if (fromStates.length === 0) errs.fromStates = 'Select at least one source state.';
    if (!toState) errs.toState = 'Select a target state.';
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    onAdd({
      name: name.trim(),
      display_name: displayName.trim(),
      from_states: fromStates,
      to_state: toState,
      allowed_when_on_hold: allowedWhenOnHold,
      expiry: null,
      inputs_at_execution: [],
      launches_forms_on_execution: [],
    });
  };

  return (
    <>
      <div className="lf-panel-backdrop" onClick={onCancel} />
      <aside className="lf-slide-panel is-open" role="dialog" aria-label="Add Transition">
        <header className="lf-slide-panel__head">
          <h3>Add Transition</h3>
          <button className="lf-btn-reset lf-slide-panel__close" onClick={onCancel} aria-label="Close">×</button>
        </header>
        <form className="lf-slide-panel__body" onSubmit={handleSubmit}>
          <label className="lf-label">Transition name <span className="lf-required">*</span>
            <input className="lf-input" value={name} onChange={(e) => handleNameChange(e.target.value)} placeholder="e.g. start_clean" />
            {errors.name && <span className="lf-field-error">{errors.name}</span>}
          </label>
          <label className="lf-label">Display name
            <input className="lf-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Start Clean" />
          </label>

          <fieldset className="lf-fieldset">
            <legend className="lf-label">From states <span className="lf-required">*</span></legend>
            {states.length === 0 ? (
              <p className="lf-field-hint">No states available. Add states first.</p>
            ) : (
              <div className="lf-checkbox-group">
                {states.map((s) => (
                  <label key={s.state_code} className="lf-checkbox">
                    <input
                      type="checkbox"
                      checked={fromStates.includes(s.state_code)}
                      onChange={() => toggleFromState(s.state_code)}
                    />
                    <span>{s.display_name || s.state_code}</span>
                  </label>
                ))}
              </div>
            )}
            {errors.fromStates && <span className="lf-field-error">{errors.fromStates}</span>}
          </fieldset>

          <label className="lf-label">To state <span className="lf-required">*</span>
            <select className="lf-select" value={toState} onChange={(e) => setToState(e.target.value)}>
              <option value="">— Select target state —</option>
              {states.filter((s) => !fromStates.includes(s.state_code)).map((s) => (
                <option key={s.state_code} value={s.state_code}>{s.display_name || s.state_code}</option>
              ))}
            </select>
            {errors.toState && <span className="lf-field-error">{errors.toState}</span>}
          </label>

          <label className="lf-checkbox">
            <input type="checkbox" checked={allowedWhenOnHold} onChange={(e) => setAllowedWhenOnHold(e.target.checked)} />
            <span>Allowed when on hold</span>
          </label>

          <div className="lf-slide-panel__actions">
            <button type="button" className="lf-btn lf-btn--ghost" onClick={onCancel}>Cancel</button>
            <button type="submit" className="lf-btn lf-btn--primary">Add Transition</button>
          </div>
        </form>
      </aside>
    </>
  );
}
