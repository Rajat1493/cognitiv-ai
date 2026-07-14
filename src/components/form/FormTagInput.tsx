'use client';

import { useState, useCallback } from 'react';
import type React from 'react';
import { Close } from '@carbon/react/icons';
import InfoIcon from './InfoIcon';
import styles from '@/styles/components/form/FormTagInput.module.scss';

interface Props {
  id: string;
  label: React.ReactNode;
  value?: string[];
  disabled?: boolean;
  description?: string;
  placeholder?: string;
  onChange?: (value: string[]) => void;
}

export default function FormTagInput({
  id,
  label,
  value = [],
  disabled,
  description,
  placeholder = 'Type and press Enter',
  onChange,
}: Props) {
  const [inputValue, setInputValue] = useState('');

  const addTag = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed || value.includes(trimmed)) return;
      onChange?.([...value, trimmed]);
      setInputValue('');
    },
    [value, onChange],
  );

  const removeTag = useCallback(
    (tag: string) => {
      onChange?.(value.filter((t) => t !== tag));
    },
    [value, onChange],
  );

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(inputValue);
    } else if (e.key === 'Backspace' && inputValue === '' && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  }

  return (
    <div className={styles.wrap}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {description && <InfoIcon description={description} />}
      </label>
      <input
        id={id}
        type="text"
        className={styles.input}
        value={inputValue}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      {value.length > 0 && (
        <div className={styles.tagRow}>
          {value.map((tag) => (
            <span key={tag} className={styles.tag}>
              <span className={styles.tagText}>{tag}</span>
              {!disabled && (
                <button
                  type="button"
                  className={styles.tagRemove}
                  aria-label={`Remove ${tag}`}
                  onClick={() => removeTag(tag)}
                >
                  <Close size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
