'use client';

import RoleGuard from '@/components/auth/RoleGuard';
import { Role } from '@/lib/auth';
import { useTranslations } from 'next-intl';
import styles from '@/styles/pages/shared.module.scss';

export default function AdminPage() {
  const t = useTranslations('nav');

  return (
    <RoleGuard allowedRoles={[Role.ADMIN]}>
      <h1 className={styles.pageTitle}>{t('admin')}</h1>
    </RoleGuard>
  );
}
