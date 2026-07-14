'use client';

import * as React from 'react';
import { useId } from 'react';
import Icon from './Icon';
import './Input.scss';

export function FieldLabel({
  children,
  htmlFor,
  optional,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  optional?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="bo-field-label">
      {children}
      {optional && <span className="bo-field-label__optional"> · optional</span>}
    </label>
  );
}

type InputBaseProps = {
  label?: React.ReactNode;
  error?: string | null;
  hint?: React.ReactNode;
  optional?: boolean;
  className?: string;
};

type InputProps = InputBaseProps &
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'>;

export function Input({ label, error, hint, optional, id, className = '', ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="bo-field">
      {label && (
        <FieldLabel htmlFor={inputId} optional={optional}>
          {label}
        </FieldLabel>
      )}
      <input
        id={inputId}
        className={`bo-input ${error ? 'bo-input--error' : ''} ${className}`.trim()}
        {...rest}
      />
      {error && <span className="bo-field__error">{error}</span>}
      {!error && hint && <span className="bo-field__hint">{hint}</span>}
    </div>
  );
}

type TextareaProps = InputBaseProps &
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>;

export function Textarea({
  label,
  error,
  hint,
  optional,
  id,
  className = '',
  rows = 3,
  ...rest
}: TextareaProps) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="bo-field">
      {label && (
        <FieldLabel htmlFor={inputId} optional={optional}>
          {label}
        </FieldLabel>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={`bo-input bo-textarea ${error ? 'bo-input--error' : ''} ${className}`.trim()}
        {...rest}
      />
      {error && <span className="bo-field__error">{error}</span>}
      {!error && hint && <span className="bo-field__hint">{hint}</span>}
    </div>
  );
}

type SelectProps = InputBaseProps & {
  children: React.ReactNode;
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'className'>;

export function Select({
  label,
  children,
  error,
  hint,
  optional,
  id,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="bo-field">
      {label && (
        <FieldLabel htmlFor={inputId} optional={optional}>
          {label}
        </FieldLabel>
      )}
      <div className="bo-select-wrap">
        <select
          id={inputId}
          className={`bo-input bo-select ${error ? 'bo-input--error' : ''}`}
          {...rest}
        >
          {children}
        </select>
        <span className="bo-select-caret">
          <Icon name="chevronDown" size={16} />
        </span>
      </div>
      {error && <span className="bo-field__error">{error}</span>}
      {!error && hint && <span className="bo-field__hint">{hint}</span>}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  label,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  label?: React.ReactNode;
}) {
  return (
    <div className="bo-field">
      {label && <FieldLabel>{label}</FieldLabel>}
      <div className="bo-search-wrap">
        <span className="bo-search-icon">
          <Icon name="search" size={16} />
        </span>
        <input
          type="text"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="bo-input bo-search-input"
        />
      </div>
    </div>
  );
}

export function Checkbox({
  label,
  desc,
  checked,
  onChange,
  id,
  disabled,
}: {
  label: React.ReactNode;
  desc?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
  disabled?: boolean;
}) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <label
      htmlFor={inputId}
      className="bo-checkbox-row"
      style={disabled ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
    >
      <input
        type="checkbox"
        id={inputId}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="bo-checkbox"
      />
      <div>
        <div className="bo-checkbox-row__label">{label}</div>
        {desc && <div className="bo-checkbox-row__desc">{desc}</div>}
      </div>
    </label>
  );
}
