'use client';

import { useState } from 'react';
import { Add, Close, ChevronDown, ChevronUp, ArrowRight } from '@carbon/react/icons';
import type {
  LifecycleTransition,
  LifecycleState,
  LifecycleProperty,
  TransitionInput,
  TransitionInputDataType,
  ExpiryDurationSource,
} from '@/types/lifecycle';
import styles from './LifecycleEditor.module.scss';

const INPUT_DATA_TYPES: { value: TransitionInputDataType; label: string }[] = [
  { value: 'string', label: 'String' },
  { value: 'integer', label: 'Integer' },
  { value: 'decimal', label: 'Decimal' },
  { value: 'date', label: 'Date' },
  { value: 'datetime', label: 'Datetime' },
  { value: 'enum_single', label: 'Enum (single)' },
];

interface TransitionsEditorProps {
  transitions: LifecycleTransition[];
  states: LifecycleState[];
  properties: LifecycleProperty[];
  onChange: (transitions: LifecycleTransition[]) => void;
}

export default function TransitionsEditor({ transitions, states, properties, onChange }: TransitionsEditorProps) {
  const [newName, setNewName] = useState('');
  const [expandedName, setExpandedName] = useState<string | null>(null);
  const durationProperties = properties.filter((p) => p.data_type === 'duration');

  function handleAdd() {
    const name = newName.trim();
    if (!name) return;
    onChange([
      ...transitions,
      {
        name,
        from_states: [],
        to_state: '',
        expiry: null,
        inputs_at_execution: [],
        launches_forms_on_execution: [],
      },
    ]);
    setNewName('');
    setExpandedName(name);
  }

  function handleRemove(name: string) {
    onChange(transitions.filter((t) => t.name !== name));
    if (expandedName === name) setExpandedName(null);
  }

  function handleUpdate(name: string, updates: Partial<LifecycleTransition>) {
    onChange(transitions.map((t) => (t.name === name ? { ...t, ...updates } : t)));
  }

  function handleToggleFromState(transitionName: string, stateCode: string) {
    const t = transitions.find((tr) => tr.name === transitionName);
    if (!t) return;
    const next = t.from_states.includes(stateCode)
      ? t.from_states.filter((s) => s !== stateCode)
      : [...t.from_states, stateCode];
    handleUpdate(transitionName, { from_states: next });
  }

  function handleSetExpiry(name: string, enabled: boolean) {
    if (enabled) {
      handleUpdate(name, {
        expiry: { enabled: true, duration_source: 'fixed', duration_value: null, duration_unit: 'minutes', property_code: null, expires_to: '' },
      });
    } else {
      handleUpdate(name, { expiry: null });
    }
  }

  function handleAddInput(name: string) {
    const t = transitions.find((tr) => tr.name === name);
    if (!t) return;
    handleUpdate(name, {
      inputs_at_execution: [...t.inputs_at_execution, { name: '', data_type: 'string', required: false }],
    });
  }

  function handleUpdateInput(transitionName: string, idx: number, updates: Partial<TransitionInput>) {
    const t = transitions.find((tr) => tr.name === transitionName);
    if (!t) return;
    const inputs = t.inputs_at_execution.map((inp, i) => (i === idx ? { ...inp, ...updates } : inp));
    handleUpdate(transitionName, { inputs_at_execution: inputs });
  }

  function handleRemoveInput(transitionName: string, idx: number) {
    const t = transitions.find((tr) => tr.name === transitionName);
    if (!t) return;
    handleUpdate(transitionName, { inputs_at_execution: t.inputs_at_execution.filter((_, i) => i !== idx) });
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  }

  return (
    <div className={styles.panelCard}>
      <div className={styles.panelHeader}>
        <h3 className={styles.panelTitle}>
          Transitions
          <span className={styles.panelCount}>({transitions.length})</span>
        </h3>
      </div>
      <div className={styles.panelBody}>
        {transitions.length === 0 && (
          <div className={styles.emptyState}>
            <span className={styles.emptyStateText}>No transitions defined yet.</span>
          </div>
        )}
        {transitions.map((t) => {
          const isExpanded = expandedName === t.name;
          return (
            <div key={t.name} className={styles.transitionCard}>
              <div className={styles.transitionHeader}>
                <span className={styles.transitionName}>{t.name}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                  {t.expiry?.enabled && (
                    <span className={styles.expiryBadge}>
                      Expires {t.expiry.duration_source === 'fixed'
                        ? `after ${t.expiry.duration_value ?? '?'} ${t.expiry.duration_unit || 'minutes'}`
                        : `per ${t.expiry.property_code ?? '?'}`
                      }
                    </span>
                  )}
                  <button
                    type="button"
                    className={styles.removeBtn}
                    onClick={() => handleRemove(t.name)}
                    aria-label={`Remove transition ${t.name}`}
                  >
                    <Close size={14} />
                  </button>
                </div>
              </div>

              {/* Mini diagram */}
              <div className={styles.miniDiagram}>
                {t.from_states.length > 0 ? (
                  t.from_states.map((f) => (
                    <span key={f} className={styles.miniChip}>{states.find((s) => s.state_code === f)?.display_name ?? f}</span>
                  ))
                ) : (
                  <span className={styles.miniChip} style={{ opacity: 0.5 }}>?</span>
                )}
                <span className={styles.miniArrow}><ArrowRight size={14} /></span>
                <span className={styles.miniLabel}>{t.name}</span>
                <span className={styles.miniArrow}><ArrowRight size={14} /></span>
                <span className={styles.miniChip}>
                  {t.to_state ? (states.find((s) => s.state_code === t.to_state)?.display_name ?? t.to_state) : '?'}
                </span>
              </div>

              {/* Expand toggle */}
              <button
                type="button"
                className={styles.collapsibleToggle}
                onClick={() => setExpandedName(isExpanded ? null : t.name)}
              >
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {isExpanded ? 'Collapse' : 'Edit details'}
              </button>

              {isExpanded && (
                <div className={styles.collapsibleBody}>
                  {/* From states multi-select */}
                  <div className={styles.inlineField}>
                    <label className={styles.inlineLabel}>From States</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-4)' }}>
                      {states.map((s) => (
                        <label key={s.state_code} className={styles.inlineCheckbox}>
                          <input
                            type="checkbox"
                            checked={t.from_states.includes(s.state_code)}
                            onChange={() => handleToggleFromState(t.name, s.state_code)}
                          />
                          {s.display_name}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* To state select */}
                  <div className={styles.inlineField}>
                    <label className={styles.inlineLabel}>To State</label>
                    <select
                      className={styles.inlineSelect}
                      value={t.to_state}
                      onChange={(e) => handleUpdate(t.name, { to_state: e.target.value })}
                    >
                      <option value="">Select a state</option>
                      {states.map((s) => (
                        <option key={s.state_code} value={s.state_code}>{s.display_name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Expiry section */}
                  <div className={styles.collapsibleSection}>
                    <label className={styles.inlineCheckbox}>
                      <input
                        type="checkbox"
                        checked={!!t.expiry?.enabled}
                        onChange={(e) => handleSetExpiry(t.name, e.target.checked)}
                      />
                      Enable Expiry
                    </label>
                    {t.expiry?.enabled && (
                      <div className={styles.collapsibleBody}>
                        <div className={styles.inlineFormRow}>
                          <div className={styles.inlineField}>
                            <label className={styles.inlineLabel}>Duration Source</label>
                            <select
                              className={styles.inlineSelect}
                              value={t.expiry.duration_source}
                              onChange={(e) =>
                                handleUpdate(t.name, {
                                  expiry: { ...t.expiry!, duration_source: e.target.value as ExpiryDurationSource },
                                })
                              }
                            >
                              <option value="fixed">Fixed</option>
                              <option value="from_property">From Property</option>
                            </select>
                          </div>
                          {t.expiry.duration_source === 'fixed' ? (
                            <div className={styles.inlineField}>
                              <label className={styles.inlineLabel}>Duration</label>
                              <div style={{ display: 'flex', gap: 'var(--spacing-4)' }}>
                                <input
                                  type="number"
                                  className={styles.inlineInput}
                                  min={1}
                                  value={t.expiry.duration_value ?? ''}
                                  onChange={(e) => {
                                    const raw = e.target.value ? parseInt(e.target.value, 10) : null;
                                    const unit = t.expiry!.duration_unit || 'minutes';
                                    const multiplier = unit === 'days' ? 1440 : unit === 'hours' ? 60 : 1;
                                    handleUpdate(t.name, {
                                      expiry: { ...t.expiry!, duration_value: raw },
                                    });
                                  }}
                                />
                                <select
                                  className={styles.inlineSelect}
                                  value={t.expiry.duration_unit}
                                  onChange={(e) => {
                                    const unit = e.target.value as 'minutes' | 'hours' | 'days';
                                    const raw = t.expiry!.duration_value;
                                    const multiplier = unit === 'days' ? 1440 : unit === 'hours' ? 60 : 1;
                                    handleUpdate(t.name, {
                                      expiry: { ...t.expiry!, duration_unit: unit },
                                    });
                                  }}
                                >
                                  <option value="minutes">Minutes</option>
                                  <option value="hours">Hours</option>
                                  <option value="days">Days</option>
                                </select>
                              </div>
                            </div>
                          ) : (
                            <div className={styles.inlineField}>
                              <label className={styles.inlineLabel}>Property</label>
                              <select
                                className={styles.inlineSelect}
                                value={t.expiry.property_code ?? ''}
                                onChange={(e) =>
                                  handleUpdate(t.name, {
                                    expiry: { ...t.expiry!, property_code: e.target.value || null },
                                  })
                                }
                              >
                                <option value="">Select a duration property</option>
                                {durationProperties.map((dp) => (
                                  <option key={dp.property_code} value={dp.property_code}>{dp.display_name}</option>
                                ))}
                              </select>
                            </div>
                          )}
                          <div className={styles.inlineField}>
                            <label className={styles.inlineLabel}>Expires To</label>
                            <select
                              className={styles.inlineSelect}
                              value={t.expiry.expires_to}
                              onChange={(e) =>
                                handleUpdate(t.name, {
                                  expiry: { ...t.expiry!, expires_to: e.target.value },
                                })
                              }
                            >
                              <option value="">Select a state</option>
                              {states.map((s) => (
                                <option key={s.state_code} value={s.state_code}>{s.display_name}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Inputs at execution */}
                  <div className={styles.collapsibleSection}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className={styles.inlineLabel}>Inputs at Execution ({t.inputs_at_execution.length})</span>
                      <button type="button" className={styles.addButton} onClick={() => handleAddInput(t.name)}>
                        <Add size={14} /> Add
                      </button>
                    </div>
                    <span className={styles.helpText}>
                      Inputs are runtime-only execution values (e.g., a lot number entered at the moment of cleaning). They are NOT stored as equipment properties.
                    </span>
                    {t.inputs_at_execution.map((inp, idx) => (
                      <div key={idx} className={styles.inlineFormRow}>
                        <div className={styles.inlineField}>
                          <label className={styles.inlineLabel}>Name</label>
                          <input
                            className={styles.inlineInput}
                            value={inp.name}
                            onChange={(e) => handleUpdateInput(t.name, idx, { name: e.target.value })}
                            placeholder="e.g. lot_number"
                          />
                        </div>
                        <div className={styles.inlineField}>
                          <label className={styles.inlineLabel}>Type</label>
                          <select
                            className={styles.inlineSelect}
                            value={inp.data_type}
                            onChange={(e) => handleUpdateInput(t.name, idx, { data_type: e.target.value as TransitionInputDataType })}
                          >
                            {INPUT_DATA_TYPES.map((dt) => (
                              <option key={dt.value} value={dt.value}>{dt.label}</option>
                            ))}
                          </select>
                        </div>
                        <label className={styles.inlineCheckbox}>
                          <input
                            type="checkbox"
                            checked={inp.required}
                            onChange={(e) => handleUpdateInput(t.name, idx, { required: e.target.checked })}
                          />
                          Req.
                        </label>
                        <button type="button" className={styles.removeBtn} onClick={() => handleRemoveInput(t.name, idx)}>
                          <Close size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Forms launched on execution — placeholder (Story #4) */}
                  <div className={styles.collapsibleSection}>
                    <span className={styles.inlineLabel}>Forms Launched on Execution</span>
                    <span className={styles.helpText}>No form templates available yet.</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Add transition form */}
        <div className={styles.inlineFormRow}>
          <div className={styles.inlineField}>
            <label className={styles.inlineLabel}>Transition Name</label>
            <input
              className={styles.inlineInput}
              value={newName}
              onChange={(e) => setNewName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              placeholder="e.g. clean"
              onKeyDown={handleKeyDown}
            />
          </div>
          <button type="button" className={styles.addButton} onClick={handleAdd} disabled={!newName.trim()}>
            <Add size={16} /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
