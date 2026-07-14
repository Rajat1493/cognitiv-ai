'use client';

import { useState } from 'react';
import { Add, Close, RadioButton } from '@carbon/react/icons';
import type { LifecycleState, LifecycleTransition } from '@/types/lifecycle';
import styles from './LifecycleEditor.module.scss';

interface StatesEditorProps {
  states: LifecycleState[];
  transitions: LifecycleTransition[];
  onChange: (states: LifecycleState[]) => void;
}

export default function StatesEditor({ states, transitions, onChange }: StatesEditorProps) {
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');

  function transitionRefsForState(code: string): string[] {
    return transitions
      .filter((t) => t.from_states.includes(code) || t.to_state === code || t.expiry?.expires_to === code)
      .map((t) => t.name);
  }

  function handleAdd() {
    const code = newCode.trim();
    if (!code) return;
    const displayName = newName.trim() || code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    onChange([...states, { state_code: code, display_name: displayName, is_initial: states.length === 0 }]);
    setNewCode('');
    setNewName('');
  }

  function handleRemove(code: string) {
    const refs = transitionRefsForState(code);
    if (refs.length > 0) return; // blocked — warning is shown inline
    onChange(states.filter((s) => s.state_code !== code));
  }

  function handleSetInitial(code: string) {
    onChange(states.map((s) => ({ ...s, is_initial: s.state_code === code })));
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
          States
          <span className={styles.panelCount}>({states.length})</span>
        </h3>
      </div>
      <div className={styles.panelBody}>
        {states.length === 0 && (
          <div className={styles.emptyState}>
            <span className={styles.emptyStateText}>No states defined yet.</span>
          </div>
        )}
        {states.map((s) => {
          const refs = transitionRefsForState(s.state_code);
          return (
            <div key={s.state_code} className={`${styles.stateRow} ${s.is_initial ? styles.stateRowActive : ''}`}>
              <button
                type="button"
                className={styles.stateInitialRadio}
                onClick={() => handleSetInitial(s.state_code)}
                title="Set as initial state"
                aria-label={`Set ${s.display_name} as initial state`}
              >
                <RadioButton size={16} style={{ color: s.is_initial ? 'var(--bhrigu-primary)' : 'var(--color-text-secondary)' }} />
              </button>
              <span className={styles.stateName}>{s.display_name}</span>
              <span className={styles.stateCode}>{s.state_code}</span>
              {refs.length > 0 && (
                <span className={styles.stateRefCount} title={`Referenced by: ${refs.join(', ')}`}>
                  {refs.length} ref{refs.length !== 1 ? 's' : ''}
                </span>
              )}
              <button
                type="button"
                className={styles.removeBtn}
                onClick={() => handleRemove(s.state_code)}
                disabled={refs.length > 0}
                title={refs.length > 0 ? `Cannot remove — referenced by: ${refs.join(', ')}` : 'Remove state'}
                aria-label={`Remove ${s.display_name}`}
              >
                <Close size={14} />
              </button>
            </div>
          );
        })}

        {/* Add state form */}
        <div className={styles.inlineFormRow}>
          <div className={styles.inlineField}>
            <label className={styles.inlineLabel}>Code</label>
            <input
              className={styles.inlineInput}
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              placeholder="e.g. cleaned"
              onKeyDown={handleKeyDown}
            />
          </div>
          <div className={styles.inlineField}>
            <label className={styles.inlineLabel}>Display Name</label>
            <input
              className={styles.inlineInput}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Cleaned"
              onKeyDown={handleKeyDown}
            />
          </div>
          <button type="button" className={styles.addButton} onClick={handleAdd} disabled={!newCode.trim()}>
            <Add size={16} /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
