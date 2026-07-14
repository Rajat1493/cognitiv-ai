'use client';

import { useTranslations } from 'next-intl';
import styles from '@/styles/pages/shared.module.scss';

export default function IntelligencePage() {
  const t = useTranslations('nav');

  return <h1 className={styles.pageTitle}>{t('intelligence')}</h1>;
}
