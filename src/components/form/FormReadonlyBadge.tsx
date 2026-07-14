'use client';

import InfoIcon from './InfoIcon';
import styles from '@/styles/components/form/FormReadonlyBadge.module.scss';

interface Props {
  label: string;
  value?: string;
  description?: string;
}

export default function FormReadonlyBadge({ label, value, description }: Props) {
  return (
    <div className={styles.wrap}>
      <span className={styles.label}>{label}</span>
      <span className={styles.tag}>{String(value ?? '—')}</span>
    </div>
  );
}
