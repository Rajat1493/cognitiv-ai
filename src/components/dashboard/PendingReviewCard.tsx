'use client';

import { Tile, Tag } from '@carbon/react';
import {
  TouchInteraction,
  UserAdmin,
  Calendar,
  CheckmarkFilled,
  WarningFilled,
} from '@carbon/react/icons';
import { useTranslations } from 'next-intl';
import type { PendingReviewEntry } from '@/types/entry';
import styles from '@/styles/components/dashboard/PendingReviewCard.module.scss';

interface PendingReviewCardProps {
  entry: PendingReviewEntry;
}

export default function PendingReviewCard({ entry }: PendingReviewCardProps) {
  const t = useTranslations('dashboard');

  const StatusIcon = entry.timingStatus === 'on-time' ? CheckmarkFilled : WarningFilled;
  const statusIconClass =
    entry.timingStatus === 'on-time' ? styles.statusOnTime : styles.statusLate;
  const statusLabel =
    entry.timingStatus === 'on-time' ? t('card.timingStatusOnTime') : t('card.timingStatusLate');

  return (
    <Tile className={styles.card}>
      <div className={styles.inner}>
        <div className={styles.topSection}>
          <div className={styles.header}>
            <div className={styles.idSection}>
              <span className={styles.entryIdLabel}>{t('card.entryId')}</span>
              <span className={styles.entryIdValue}>{entry.entryId}</span>
            </div>
            <Tag type="outline" size="sm" className={styles.pendingReviewTag}>
              {t('pendingReview')}
            </Tag>
          </div>
          <p className={styles.version}>
            {t('card.versionPrefix')} {entry.version}
          </p>
        </div>

        <div className={styles.detailsBlock}>
          <div className={styles.detailRow}>
            <TouchInteraction size={16} className={styles.detailIcon} />
            <div className={styles.detailContent}>
              <span className={styles.detailLabel}>{t('card.category')}</span>
              <span className={styles.detailValue}>{entry.category}</span>
            </div>
          </div>

          <div className={styles.detailRow}>
            <UserAdmin size={16} className={styles.detailIcon} />
            <div className={styles.detailContent}>
              <span className={styles.detailLabel}>{t('card.reviewer')}</span>
              <span className={styles.detailValue}>{entry.reviewer}</span>
            </div>
          </div>

          <div className={styles.detailRow}>
            <Calendar size={16} className={styles.detailIcon} />
            <div className={styles.detailContent}>
              <span className={styles.detailLabel}>{t('card.dueDate')}</span>
              <span className={styles.detailValue}>{entry.dueDate}</span>
            </div>
          </div>

          <div className={styles.detailRow}>
            <StatusIcon size={16} className={`${styles.detailIcon} ${statusIconClass}`} />
            <div className={styles.detailContent}>
              <span className={styles.detailLabel}>{t('card.status')}</span>
              <span className={styles.detailValue}>{statusLabel}</span>
            </div>
          </div>
        </div>
      </div>
    </Tile>
  );
}
