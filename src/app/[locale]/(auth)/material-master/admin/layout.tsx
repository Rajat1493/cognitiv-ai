import * as React from 'react';
import Link from 'next/link';
import Icon from '@/components/material-master/Icon';

const ADMIN_NAV = [
  { href: '/material-master/admin/lifecycle-config', label: 'Lifecycle configuration' },
  { href: '/material-master/admin/null-handling', label: 'ERP NULL handling' },
  { href: '/material-master/admin/signing-accounts', label: 'Signing accounts' },
  { href: '/material-master/admin/archival-sweep', label: 'Archival sweep' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bo-page" style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 24 }}>
      <aside
        className="bo-card"
        style={{ padding: 16, height: 'fit-content', position: 'sticky', top: 24 }}
      >
        <div className="bo-eyebrow" style={{ marginBottom: 12 }}>
          Admin
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Link
            href="/"
            className="bo-admin-nav__back"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              color: 'var(--bo-muted)',
              padding: '6px 8px',
              marginBottom: 8,
            }}
          >
            <Icon name="arrowLeft" size={12} />
            Back to materials
          </Link>
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                fontSize: 13,
                color: 'var(--bo-ink-2)',
                fontWeight: 500,
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div>{children}</div>
    </div>
  );
}
