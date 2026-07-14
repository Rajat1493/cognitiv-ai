'use client';

import RoleGuard from '@/components/auth/RoleGuard';
import { Role } from '@/lib/auth';
import styles from '@/styles/pages/shared.module.scss';

export default function ReviewerDashboardPage() {
  return (
    <RoleGuard allowedRoles={[Role.ADMIN, Role.REVIEWER]}>
      <h1 className={styles.pageTitle}>Reviewer Dashboard</h1>
    </RoleGuard>
  );
}
