'use client';

import RoleGuard from '@/components/auth/RoleGuard';
import { Role } from '@/lib/auth';
import styles from '@/styles/pages/shared.module.scss';

export default function UserDashboardPage() {
  return (
    <RoleGuard allowedRoles={[Role.ADMIN, Role.USER]}>
      <h1 className={styles.pageTitle}>User Dashboard</h1>
    </RoleGuard>
  );
}
