'use client';

import { useTranslations } from 'next-intl';
import styles from '@/styles/pages/shared.module.scss';

export default function DashboardPage() {
  const t = useTranslations('dashboard');

  return (
    <div>
      <h1 className={styles.pageTitle}>{t('title')}</h1>
    </div>
  );
}
