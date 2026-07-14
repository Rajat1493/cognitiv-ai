'use client';

import { useAuth, Role } from '@/lib/auth';
import { useTranslations } from 'next-intl';

interface RoleGuardProps {
  allowedRoles: Role[];
  children: React.ReactNode;
}

export default function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { currentRoles } = useAuth();
  const t = useTranslations('auth');

  const hasAccess =
    currentRoles.includes(Role.SUPER_ADMIN) ||
    allowedRoles.some((role) => currentRoles.includes(role));

  if (!hasAccess) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '50vh',
          color: 'var(--color-text-secondary)',
          fontFamily: 'var(--font-family-primary)',
          fontSize: 'var(--font-size-body)',
        }}
      >
        {t('unauthorized')}
      </div>
    );
  }

  return <>{children}</>;
}
