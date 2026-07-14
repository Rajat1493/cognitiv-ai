'use client';

import React, { type ReactNode } from 'react';
import './FormFields.scss';

// ═══════════════════════════════════════════════════════════════════════════════
// Shared form field components for all Equipment Master panels.
// Uses the same styling as lifecycle PropertiesPanel (lf-* classes).
// ═══════════════════════════════════════════════════════════════════════════════

// ── Text Input ──────────────────────────────────────────────────────────────
interface FormInputProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  type?: string;
  min?: number;
  max?: number;
  step?: string | number;
  error?: string;
}

export function FormInput({
  id,
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  disabled,
  required,
  type = 'text',
  min,
  max,
  step,
  error,
}: FormInputProps) {
  return (
    <label className="lf-label">
      {label} {required && <span className="lf-required">*</span>}
      <input
        id={id}
        className="lf-input"
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
      />
      {error && <span className="lf-field-error">{error}</span>}
    </label>
  );
}

// ── Textarea ────────────────────────────────────────────────────────────────
interface FormTextareaProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  error?: string;
}

export function FormTextarea({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows = 2,
  required,
  error,
}: FormTextareaProps) {
  return (
    <label className="lf-label">
      {label} {required && <span className="lf-required">*</span>}
      <textarea
        id={id}
        className="lf-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
      />
      {error && <span className="lf-field-error">{error}</span>}
    </label>
  );
}

// ── Select ──────────────────────────────────────────────────────────────────
interface FormSelectOption {
  value: string;
  label: string;
}

interface FormSelectProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FormSelectOption[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
}

export function FormSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  required,
  disabled,
  error,
}: FormSelectProps) {
  return (
    <label className="lf-label">
      {label} {required && <span className="lf-required">*</span>}
      <select
        id={id}
        className="lf-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <span className="lf-field-error">{error}</span>}
    </label>
  );
}

// ── Checkbox ────────────────────────────────────────────────────────────────
interface FormCheckboxProps {
  id?: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function FormCheckbox({ id, label, checked, onChange, disabled }: FormCheckboxProps) {
  return (
    <label className="lf-checkbox">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span>{label}</span>
    </label>
  );
}

// ── Form Row (grid layout) ──────────────────────────────────────────────────
export function FormRow({ children }: { children: ReactNode }) {
  return <div className="lf-form-row">{children}</div>;
}

// ── Section Label ───────────────────────────────────────────────────────────
interface FormSectionProps {
  title: string;
  children?: ReactNode;
}

export function FormSection({ title, children }: FormSectionProps) {
  return (
    <fieldset className="lf-fieldset">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}
