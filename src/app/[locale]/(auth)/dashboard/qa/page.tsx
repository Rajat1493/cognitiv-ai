'use client';

import RoleGuard from '@/components/auth/RoleGuard';
import { Role } from '@/lib/auth';
import styles from '@/styles/pages/shared.module.scss';

export default function QADashboardPage() {
  return (
    <RoleGuard allowedRoles={[Role.ADMIN, Role.QUALITY_ASSURANCE]}>
      <h1 className={styles.pageTitle}>QA Dashboard</h1>
    </RoleGuard>
  );
}
