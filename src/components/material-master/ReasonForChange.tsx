'use client';

import * as React from 'react';

export const REASON_MIN_LENGTH = 20;

export default function ReasonForChange({
  value,
  onChange,
  placeholder = 'e.g. Stability study extended shelf life to 36 months per Doc XYZ-123',
  label = 'Reason for change',
  helpText,
  rows = 3,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label?: string;
  helpText?: string;
  rows?: number;
}) {
  const len = value.trim().length;
  const valid = len >= REASON_MIN_LENGTH;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label className="bo-label" style={{ fontSize: 11 }}>
        {label} <span style={{ color: 'var(--bo-danger)' }}>*</span>
      </label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="bo-input"
        style={{ resize: 'vertical', minHeight: 64 }}
      />
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 11,
          color: valid ? 'var(--bo-muted)' : 'var(--bo-danger)',
        }}
      >
        <span>
          {helpText ?? `Minimum ${REASON_MIN_LENGTH} characters. Recorded in audit trail.`}
        </span>
        <span>
          {len} / {REASON_MIN_LENGTH}
        </span>
      </div>
    </div>
  );
}

export function isReasonValid(v: string) {
  return v.trim().length >= REASON_MIN_LENGTH;
}
