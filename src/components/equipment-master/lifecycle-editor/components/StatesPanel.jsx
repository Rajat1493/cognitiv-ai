// =============================================================================
// StatesPanel — Story #1B AC2.
// =============================================================================
import React, { useMemo, useState } from 'react';
import './StatesPanel.scss';

const CODE_REGEX = /^[a-z][a-z0-9_]*$/;

export default function StatesPanel({ states, transitions, onChange, focusTarget, onJumpTransition }) {
  const [draftCode, setDraftCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [removeWarning, setRemoveWarning] = useState(null); // state_code with active warning

  const referenceCount = useMemo(() => {
    const map = new Map();
    states.forEach((s) => map.set(s.state_code, { in: 0, out: 0 }));
    transitions.forEach((t) => {
      (t.from_states || []).forEach((sc) => {
        if (map.has(sc)) map.get(sc).out += 1;
      });
      if (t.to_state && map.has(t.to_state)) map.get(t.to_state).in += 1;
    });
    return map;
  }, [states, transitions]);

  // Map state_code → list of transition names that reference it
  const referencingTransitions = useMemo(() => {
    const map = new Map();
    states.forEach((s) => map.set(s.state_code, []));
    transitions.forEach((t) => {
      (t.from_states || []).forEach((sc) => {
        if (map.has(sc) && !map.get(sc).includes(t.name)) map.get(sc).push(t.name);
      });
      if (t.to_state && map.has(t.to_state) && !map.get(t.to_state).includes(t.name)) {
        map.get(t.to_state).push(t.name);
      }
    });
    return map;
  }, [states, transitions]);

  const addState = () => {
    const code = draftCode.trim();
    if (!CODE_REGEX.test(code))   return setCodeError('Use snake_case, e.g. "in_use".');
    if (states.some((s) => s.state_code === code)) return setCodeError('State code already exists.');
    setCodeError('');
    onChange([...states, {
      state_code: code,
      display_name: code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      is_initial: states.length === 0,
      is_terminal: false,
      description: '',
    }]);
    setDraftCode('');
  };

  const update = (idx, patch) => {
    onChange(states.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const setInitial = (idx) => {
    onChange(states.map((s, i) => ({ ...s, is_initial: i === idx })));
  };

  const setTerminal = (idx) => {
    onChange(states.map((s, i) => ({ ...s, is_terminal: i === idx ? !s.is_terminal : false })));
  };

  const remove = (idx) => {
    const code = states[idx].state_code;
    const refs = referencingTransitions.get(code) || [];
    if (refs.length > 0) {
      setRemoveWarning(code);
      return;
    }
    setRemoveWarning(null);
    onChange(states.filter((_, i) => i !== idx));
  };

  return (
    <section className="lf-panel lf-states">
      <div className="lf-panel__head">
        <div>
          <h2 className="lf-panel__title">States</h2>
          <p className="lf-panel__sub">Define the lifecycle stages. Pick one as the initial state for new instances.</p>
        </div>
        <span className="lf-panel__count">{states.length}</span>
      </div>

      <ul className="lf-states__list">
        {states.map((s, i) => {
          const counts = referenceCount.get(s.state_code) || { in: 0, out: 0 };
          const totalRefs = counts.in + counts.out;
          const isFocused = focusTarget === s.state_code;
          const refs = referencingTransitions.get(s.state_code) || [];
          const showWarning = removeWarning === s.state_code;
          return (
            <li key={s.state_code + i} className={`lf-state-row ${s.is_initial ? 'is-initial' : ''} ${isFocused ? 'is-focused' : ''}`} data-state-code={s.state_code}>
              <label className="lf-state-row__radio" title="Mark as initial">
                <input
                  type="radio"
                  name="lf-initial-state"
                  checked={!!s.is_initial}
                  onChange={() => setInitial(i)}
                />
                <span className="lf-state-row__radio-mark" />
              </label>

              <div className="lf-state-row__codes">
                <input
                  className="lf-state-row__name"
                  value={s.display_name || ''}
                  placeholder="Display name"
                  onChange={(e) => update(i, { display_name: e.target.value })}
                />
                <code className="lf-state-row__code">{s.state_code}</code>
              </div>

              <div className="lf-state-row__meta">
                {s.is_initial && <span className="lf-chip lf-chip--initial">Initial</span>}
                {s.is_terminal && <span className="lf-chip lf-chip--terminal">Terminal</span>}
                <label className="lf-checkbox lf-checkbox--compact" title="Terminal state (no outgoing transitions)">
                  <input type="checkbox" checked={!!s.is_terminal} onChange={() => setTerminal(i)} />
                  <span>Terminal</span>
                </label>
              <button
                className="lf-state-row__remove lf-btn-reset"
                onClick={() => remove(i)}
                title={totalRefs > 0 ? 'Cannot remove — referenced by transitions.' : 'Remove'}
                aria-label="Remove state"
              >×</button>
              </div>

              {showWarning && refs.length > 0 && (
                <div className="lf-state-row__warning">
                  <span>Cannot remove <strong>{s.state_code}</strong> — referenced by transitions: </span>
                  {refs.map((name, j) => (
                    <React.Fragment key={name}>
                      {j > 0 && ', '}
                      <button
                        className="lf-btn-reset lf-state-row__warning-link"
                        onClick={() => { setRemoveWarning(null); onJumpTransition?.(name); }}
                      >{name}</button>
                    </React.Fragment>
                  ))}
                  <span>. Remove or update those transitions first.</span>
                  <button className="lf-btn-reset lf-state-row__warning-dismiss" onClick={() => setRemoveWarning(null)} aria-label="Dismiss">×</button>
                </div>
              )}
            </li>
          );
        })}

        {states.length === 0 && (
          <li className="lf-state-row__empty">No states yet. Start by adding one below.</li>
        )}
      </ul>

      <div className="lf-states__add">
        <input
          className="lf-input"
          placeholder="state_code (snake_case)"
          value={draftCode}
          onChange={(e) => { setDraftCode(e.target.value); setCodeError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') addState(); }}
        />
        <button className="lf-btn lf-btn--secondary" onClick={addState} type="button">+ Add state</button>
        {codeError && <p className="lf-states__error">{codeError}</p>}
      </div>
    </section>
  );
}
