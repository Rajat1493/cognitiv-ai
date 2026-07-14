'use client';

import * as React from 'react';
import Link from 'next/link';
import Icon from './Icon';

export default function HeaderCard({
  crumbs,
  actions,
}: {
  crumbs: Array<{ label: React.ReactNode; href?: string }>;
  actions?: React.ReactNode;
}) {
  return (
    <div className="bo-card bo-header-card">
      <div className="bo-header-row">
        <div className="bo-crumb">
          <Icon name="chevronRight" size={18} className="bo-crumb__chev" />
          {crumbs.map((c, i) => (
            <React.Fragment key={i}>
              {i > 0 && <Icon name="chevronRight" size={14} className="bo-crumb__chev" />}
              {c.href ? <Link href={c.href}>{c.label}</Link> : <span>{c.label}</span>}
            </React.Fragment>
          ))}
        </div>
        {actions && <div className="bo-header-actions">{actions}</div>}
      </div>
    </div>
  );
}
