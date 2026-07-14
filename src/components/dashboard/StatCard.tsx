import type { CarbonIconType } from '@carbon/react/icons';
import { isValidElement, type ReactNode } from 'react';
import styles from '@/styles/components/dashboard/StatCard.module.scss';

type CardVariant = 'primary' | 'purple' | 'error';

const variantClass: Record<CardVariant, string | undefined> = {
  primary: undefined,
  purple: styles.cardPurple,
  error: styles.cardError,
};

interface StatCardProps {
  icon: CarbonIconType | ReactNode;
  count: number;
  title: string;
  variant?: CardVariant;
}

export default function StatCard({ icon, count, title, variant = 'primary' }: StatCardProps) {
  const extraClass = variantClass[variant];
  const Icon = icon as CarbonIconType;
  return (
    <div className={[styles.card, extraClass].filter(Boolean).join(' ')}>
      <div className={styles.header}>
        <div className={styles.countWrapper}>
          <span className={styles.count}>{count}</span>
        </div>
        <div className={styles.icon}>{isValidElement(icon) ? icon : <Icon size={32} />}</div>
      </div>
      <p className={styles.title}>{title}</p>
    </div>
  );
}
