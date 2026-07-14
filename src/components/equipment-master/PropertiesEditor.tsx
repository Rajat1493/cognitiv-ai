'use client';

import { useState } from 'react';
import { Add, Close, ChevronDown, ChevronUp } from '@carbon/react/icons';
import type { LifecycleProperty, PropertyDataType, LifecycleTransition } from '@/types/lifecycle';
import styles from './LifecycleEditor.module.scss';

const DATA_TYPES: { value: PropertyDataType; label: string }[] = [
  { value: 'string', label: 'String' },
  { value: 'integer', label: 'Integer' },
  { value: 'decimal', label: 'Decimal' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'duration', label: 'Duration' },
  { value: 'date', label: 'Date' },
  { value: 'datetime', label: 'Datetime' },
  { value: 'enum_single', label: 'Enum (single)' },
];

interface PropertiesEditorProps {
  properties: LifecycleProperty[];
  transitions: LifecycleTransition[];
  onChange: (properties: LifecycleProperty[]) => void;
}

export default function PropertiesEditor({ properties, transitions, onChange }: PropertiesEditorProps) {
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<PropertyDataType>('string');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function transitionRefsForProperty(code: string): string[] {
    return transitions
      .filter((t) => t.expiry?.property_code === code)
      .map((t) => t.name);
  }

  function handleAdd() {
    const code = newCode.trim();
    if (!code) return;
    const displayName = newName.trim() || code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    onChange([
      ...properties,
      {
        property_code: code,
        display_name: displayName,
        description: null,
        data_type: newType,
        is_required: false,
        operator_editable: true,
        default_value: null,
        validation_rules: null,
      },
    ]);
    setNewCode('');
    setNewName('');
    setNewType('string');
  }

  function handleRemove(code: string) {
    const refs = transitionRefsForProperty(code);
    if (refs.length > 0) return;
    onChange(properties.filter((p) => p.property_code !== code));
  }

  function handleUpdate(code: string, updates: Partial<LifecycleProperty>) {
    onChange(properties.map((p) => (p.property_code === code ? { ...p, ...updates } : p)));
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
          Properties
          <span className={styles.panelCount}>({properties.length})</span>
        </h3>
      </div>
      <div className={styles.panelBody}>
        {properties.length === 0 && (
          <div className={styles.emptyState}>
            <span className={styles.emptyStateText}>No properties defined yet.</span>
          </div>
        )}
        {properties.map((p) => {
          const refs = transitionRefsForProperty(p.property_code);
          const isExpanded = expandedId === p.property_code;
          return (
            <div key={p.property_code} className={styles.propertyRow}>
              <div className={styles.propertyHeader}>
                <span className={styles.propertyName}>{p.display_name}</span>
                <span className={styles.propertyType}>{p.data_type}</span>
                {refs.length > 0 && (
                  <span className={styles.stateRefCount} title={`Referenced by: ${refs.join(', ')}`}>
                    {refs.length} ref{refs.length !== 1 ? 's' : ''}
                  </span>
                )}
                <button
                  type="button"
                  className={styles.removeBtn}
                  onClick={() => handleRemove(p.property_code)}
                  disabled={refs.length > 0}
                  title={refs.length > 0 ? `Cannot remove — referenced by: ${refs.join(', ')}` : 'Remove property'}
                  aria-label={`Remove ${p.display_name}`}
                >
                  <Close size={14} />
                </button>
              </div>
              <div className={styles.propertyFlags}>
                <span className={styles.propertyCode}>{p.property_code}</span>
                {p.is_required && <span>Required</span>}
                {p.operator_editable && <span>Operator Editable</span>}
              </div>

              {/* Expandable detail editor */}
              <button
                type="button"
                className={styles.collapsibleToggle}
                onClick={() => setExpandedId(isExpanded ? null : p.property_code)}
              >
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {isExpanded ? 'Collapse' : 'Edit details'}
              </button>

              {isExpanded && (
                <div className={styles.collapsibleBody}>
                  <div className={styles.inlineFormRow}>
                    <div className={styles.inlineField}>
                      <label className={styles.inlineLabel}>Display Name</label>
                      <input
                        className={styles.inlineInput}
                        value={p.display_name}
                        onChange={(e) => handleUpdate(p.property_code, { display_name: e.target.value })}
                      />
                    </div>
                    <div className={styles.inlineField}>
                      <label className={styles.inlineLabel}>Data Type</label>
                      <select
                        className={styles.inlineSelect}
                        value={p.data_type}
                        onChange={(e) => handleUpdate(p.property_code, { data_type: e.target.value as PropertyDataType })}
                      >
                        {DATA_TYPES.map((dt) => (
                          <option key={dt.value} value={dt.value}>{dt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className={styles.inlineFormRow}>
                    <label className={styles.inlineCheckbox}>
                      <input
                        type="checkbox"
                        checked={p.is_required}
                        onChange={(e) => handleUpdate(p.property_code, { is_required: e.target.checked })}
                      />
                      Required
                    </label>
                    <label className={styles.inlineCheckbox}>
                      <input
                        type="checkbox"
                        checked={p.operator_editable}
                        onChange={(e) => handleUpdate(p.property_code, { operator_editable: e.target.checked })}
                      />
                      Operator Editable
                    </label>
                  </div>
                  <div className={styles.inlineField}>
                    <label className={styles.inlineLabel}>Default Value</label>
                    <input
                      className={styles.inlineInput}
                      value={p.default_value != null ? String(p.default_value) : ''}
                      onChange={(e) => handleUpdate(p.property_code, { default_value: e.target.value || null })}
                      placeholder="Optional default"
                    />
                  </div>
                  <div className={styles.inlineField}>
                    <label className={styles.inlineLabel}>Description</label>
                    <input
                      className={styles.inlineInput}
                      value={p.description ?? ''}
                      onChange={(e) => handleUpdate(p.property_code, { description: e.target.value || null })}
                      placeholder="Optional description"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Add property form */}
        <div className={styles.inlineFormRow}>
          <div className={styles.inlineField}>
            <label className={styles.inlineLabel}>Code</label>
            <input
              className={styles.inlineInput}
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              placeholder="e.g. clean_expiry"
              onKeyDown={handleKeyDown}
            />
          </div>
          <div className={styles.inlineField}>
            <label className={styles.inlineLabel}>Name</label>
            <input
              className={styles.inlineInput}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Clean Expiry"
              onKeyDown={handleKeyDown}
            />
          </div>
          <div className={styles.inlineField}>
            <label className={styles.inlineLabel}>Type</label>
            <select className={styles.inlineSelect} value={newType} onChange={(e) => setNewType(e.target.value as PropertyDataType)}>
              {DATA_TYPES.map((dt) => (
                <option key={dt.value} value={dt.value}>{dt.label}</option>
              ))}
            </select>
          </div>
          <button type="button" className={styles.addButton} onClick={handleAdd} disabled={!newCode.trim()}>
            <Add size={16} /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
