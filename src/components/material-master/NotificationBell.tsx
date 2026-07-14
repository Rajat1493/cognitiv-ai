'use client';

import * as React from 'react';
import Icon from './Icon';
import StatusPill from './StatusPill';
import Link from 'next/link';
import './NotificationBell.scss';

// Notification type vocabulary per UI spec §13. Mirrors the platform
// event_log event types that produce in-app notifications:
//   - ERP_DRAFT_AWAITING_REVIEW       — MM-C2 sub-case (a) and MM-C4 path B
//   - ERP_CREATION_HARD_FAIL          — MM-C2 sub-case (c) signing failure
//   - ERP_DRAFT_UPDATED               — MM-C4 path C
//   - ERP_DRAFT_STALE_THRESHOLD       — MM-C4 path C threshold exceeded
//   - RECONCILIATION_BLOCKED          — MM-C3-blocked (in-approval)
//   - RECONCILIATION_TIMEOUT          — MM-C3-blocked retry-threshold
//   - ARCHIVAL_DRY_RUN_COMPLETED      — MM-C12
//   - SIGNING_ACCOUNT_DEACTIVATED     — MM-PLATFORM-SSA
type NotifyKind = 'info' | 'warning' | 'danger' | 'success';
type NotifyType =
  | 'ERP_DRAFT_AWAITING_REVIEW'
  | 'ERP_CREATION_HARD_FAIL'
  | 'ERP_DRAFT_UPDATED'
  | 'ERP_DRAFT_STALE_THRESHOLD'
  | 'RECONCILIATION_BLOCKED'
  | 'RECONCILIATION_TIMEOUT'
  | 'ARCHIVAL_DRY_RUN_COMPLETED'
  | 'SIGNING_ACCOUNT_DEACTIVATED';

const TYPE_KIND: Record<NotifyType, NotifyKind> = {
  ERP_DRAFT_AWAITING_REVIEW: 'info',
  ERP_CREATION_HARD_FAIL: 'danger',
  ERP_DRAFT_UPDATED: 'info',
  ERP_DRAFT_STALE_THRESHOLD: 'warning',
  RECONCILIATION_BLOCKED: 'warning',
  RECONCILIATION_TIMEOUT: 'danger',
  ARCHIVAL_DRY_RUN_COMPLETED: 'success',
  SIGNING_ACCOUNT_DEACTIVATED: 'warning',
};

const SAMPLE: Array<{
  id: string;
  type: NotifyType;
  title: string;
  body: string;
  when: string;
  href: string;
}> = [
  {
    id: '1',
    type: 'ERP_DRAFT_AWAITING_REVIEW',
    title: 'New Draft from ERP awaiting review',
    body: 'FG-ASPIRIN-100 has new Draft v2.0 (MM-C2 sub-case a). Review and promote.',
    when: '4h ago',
    href: '/',
  },
  {
    id: '2',
    type: 'ERP_CREATION_HARD_FAIL',
    title: 'ERP creation hard-failed (signing)',
    body: 'Auto-advance signing account unavailable; payload for RM-API-008 rejected to error queue (MM-C2 sub-case c).',
    when: '1h ago',
    href: '/material-master/admin/signing-accounts',
  },
  {
    id: '3',
    type: 'RECONCILIATION_BLOCKED',
    title: 'Reconciliation blocked',
    body: 'RM-API-005 is in Pending Approval; ERP update queued for retry (MM-C3-blocked).',
    when: '2h ago',
    href: '/',
  },
  {
    id: '4',
    type: 'ERP_DRAFT_STALE_THRESHOLD',
    title: 'Rolling Draft past stale threshold',
    body: 'RM-API-012 Draft has accumulated 100+ ERP rolls without promotion (MM-C4 path C).',
    when: '1d ago',
    href: '/',
  },
  {
    id: '5',
    type: 'RECONCILIATION_TIMEOUT',
    title: 'Reconciliation timed out',
    body: 'RM-API-005 has been in approval >24 retries; ERP payload moved to manual-resolution queue (MM-C3 timeout).',
    when: '2d ago',
    href: '/',
  },
];

export default function NotificationBell() {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="bo-notify" ref={ref}>
      <button
        type="button"
        className="bo-notify__btn"
        aria-label="Notifications"
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="bell" size={16} />
        {SAMPLE.length > 0 && <span className="bo-notify__dot">{SAMPLE.length}</span>}
      </button>
      {open && (
        <div className="bo-notify__panel">
          <div className="bo-notify__head">
            <div style={{ fontWeight: 700 }}>Notifications</div>
            <div className="bo-meta">{SAMPLE.length} unread</div>
          </div>
          <div className="bo-notify__list">
            {SAMPLE.map((n) => (
              <Link
                key={n.id}
                href={n.href}
                className="bo-notify__item"
                onClick={() => setOpen(false)}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 2,
                  }}
                >
                  <StatusPill kind={TYPE_KIND[n.type]} showIcon={false}>
                    {n.type}
                  </StatusPill>
                </div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{n.title}</div>
                <div className="bo-meta" style={{ marginTop: 2 }}>
                  {n.body}
                </div>
                <div className="bo-meta" style={{ marginTop: 4, fontSize: 11 }}>
                  {n.when}
                </div>
              </Link>
            ))}
          </div>
          <div className="bo-notify__foot">
            <span className="bo-meta" style={{ fontSize: 11 }}>
              Sample data · backend notifications endpoint pending
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
