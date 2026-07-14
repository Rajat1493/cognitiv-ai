'use client';

import type React from 'react';
import InfoIcon from './InfoIcon';
import styles from '@/styles/components/form/FormDatePicker.module.scss';

interface Props {
  id: string;
  label: React.ReactNode;
  value?: string;
  disabled?: boolean;
  required?: boolean;
  description?: string;
  onChange?: (value: string) => void;
}

export default function FormDatePicker({
  id,
  label,
  value,
  disabled,
  required,
  description,
  onChange,
}: Props) {
  const dateValue = value ? new Date(value).toISOString().split('T')[0] : '';

  return (
    <div className={styles.wrap}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && <span className={styles.req}> *</span>}
        {description && <InfoIcon description={description} />}
      </label>
      <input
        id={id}
        type="date"
        className={styles.input}
        value={dateValue}
        disabled={disabled}
        onChange={(e) => {
          const d = e.target.value ? new Date(e.target.value).toISOString() : '';
          onChange?.(d);
        }}
      />
    </div>
  );
}
