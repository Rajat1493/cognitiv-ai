import * as React from 'react';
import Icon from './Icon';
import './StatusPill.scss';

export type StatusKind =
  | 'effective'
  | 'pending'
  | 'draft'
  | 'discarded'
  | 'superseded'
  | 'archived'
  | 'cancelled'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

const KIND_FROM_API: Record<string, StatusKind> = {
  EFFECTIVE: 'effective',
  PENDING_APPROVAL: 'pending',
  DRAFT: 'draft',
  DISCARDED: 'discarded',
  SUPERSEDED: 'superseded',
  ARCHIVED: 'archived',
  CANCELLED: 'cancelled',
};

const ICON_FOR_KIND: Partial<Record<StatusKind, string>> = {
  effective: 'check',
  pending: 'clock',
  draft: 'edit',
  superseded: 'arrowDown',
  archived: 'archive',
  discarded: 'x',
  cancelled: 'x',
};

export function statusKindFromVersion(status: string | undefined): StatusKind {
  if (!status) return 'neutral';
  return KIND_FROM_API[status] || 'neutral';
}

export default function StatusPill({
  kind,
  children,
  showIcon = true,
}: {
  kind: StatusKind;
  children: React.ReactNode;
  showIcon?: boolean;
}) {
  const iconName = ICON_FOR_KIND[kind];
  return (
    <span className={`bo-status-pill bo-status--${kind}`}>
      {showIcon && iconName && <Icon name={iconName} size={11} strokeWidth={2.4} />}
      {children}
    </span>
  );
}
