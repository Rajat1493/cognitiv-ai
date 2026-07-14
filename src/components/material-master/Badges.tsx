import * as React from 'react';
import './Badges.scss';

export function SourceTypeBadge({
  sourceSystem,
}: {
  sourceSystem?: string | null;
}) {
  const isPlatform = !sourceSystem || sourceSystem === 'PLATFORM';
  return (
    <span
      className={`bo-source-badge ${isPlatform ? 'is-app' : 'is-erp'}`}
      title={sourceSystem ?? 'PLATFORM'}
    >
      {isPlatform ? 'App' : 'ERP'}
    </span>
  );
}

const DOMAIN_FLAGS = ['MFG', 'LIMS', 'LES', 'CMMS'] as const;
export type DomainFlag = (typeof DOMAIN_FLAGS)[number];

export function DomainFlagBadges({
  active = ['MFG'],
  all = DOMAIN_FLAGS as readonly DomainFlag[],
}: {
  active?: readonly DomainFlag[];
  all?: readonly DomainFlag[];
}) {
  return (
    <span className="bo-domain-flags">
      {all.map((flag) => (
        <span
          key={flag}
          className={`bo-domain-flag ${active.includes(flag) ? 'is-active' : 'is-inactive'}`}
        >
          {flag}
        </span>
      ))}
    </span>
  );
}
