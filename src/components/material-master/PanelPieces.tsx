'use client';

import * as React from 'react';
import Icon from './Icon';

export function SectionHeader({ title, desc }: { title: React.ReactNode; desc?: React.ReactNode }) {
  return (
    <div className="bo-section-header">
      <div className="bo-section-header__title">{title}</div>
      {desc && <div className="bo-section-header__desc">{desc}</div>}
    </div>
  );
}

export function DomainChip({
  value,
  desc,
  locked,
  on,
  onClick,
}: {
  value: string;
  desc?: string;
  locked?: boolean;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <div
      onClick={locked ? undefined : onClick}
      className={`bo-domain-chip ${on ? 'is-on' : ''} ${locked ? 'is-locked' : ''}`}
    >
      <input
        type="checkbox"
        checked={on}
        readOnly
        className="bo-domain-chip__check"
      />
      <div className="bo-domain-chip__body">
        <div className="bo-domain-chip__value">{value}</div>
        {desc && <div className="bo-domain-chip__desc">{desc}</div>}
      </div>
      {locked && <Icon name="lock" size={12} color="var(--bo-muted-2)" />}
    </div>
  );
}

export function BooleanToggle({
  label,
  desc,
  value,
  onChange,
}: {
  label: React.ReactNode;
  desc?: React.ReactNode;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="bo-toggle-row" onClick={() => onChange(!value)}>
      <div>
        <div className="bo-toggle-row__label">{label}</div>
        {desc && <div className="bo-toggle-row__desc">{desc}</div>}
      </div>
      <div className={`bo-toggle ${value ? 'is-on' : ''}`}>
        <div className="bo-toggle__knob" />
      </div>
    </div>
  );
}
