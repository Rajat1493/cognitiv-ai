'use client';

import { Tile, Tag } from '@carbon/react';
import {
  TouchInteraction,
  CheckmarkFilled,
  WarningAltFilled,
  ErrorFilled,
  Bot,
} from '@carbon/react/icons';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import type { Entry } from '@/types/entry';
import styles from '@/styles/components/dashboard/EntryCard.module.scss';

interface EntryCardProps {
  entry: Entry;
}

const STATUS_TAG_TYPE: Record<Entry['status'], 'blue' | 'gray' | 'teal' | 'red'> = {
  drafts: 'blue',
  pendingReview: 'gray',
  pendingApproval: 'teal',
  rejected: 'red',
};

export default function EntryCard({ entry }: EntryCardProps) {
  const t = useTranslations('dashboard');
  const locale = useLocale();

  const domainParam = entry.domainKeyId
    ? `&domainKeyId=${encodeURIComponent(entry.domainKeyId)}`
    : '';
  const studioHref = entry.blueprintId
    ? `/${locale}/blueprint-studio?blueprintId=${encodeURIComponent(entry.blueprintId)}${entry.versionId ? `&versionId=${encodeURIComponent(entry.versionId)}` : ''}${domainParam}`
    : undefined;

  const ConfidenceIcon =
    entry.aiConfidence >= 90
      ? CheckmarkFilled
      : entry.aiConfidence >= 70
        ? WarningAltFilled
        : ErrorFilled;
  const confidenceIconClass =
    entry.aiConfidence >= 90
      ? styles.confidenceSuccess
      : entry.aiConfidence >= 70
        ? styles.confidenceWarning
        : styles.confidenceError;

  const card = (
    <Tile className={styles.card}>
      <div className={styles.inner}>
        <div className={styles.topSection}>
          <div className={styles.header}>
            <div className={styles.idSection}>
              <span className={styles.entryIdLabel}>{t('card.entryId')}</span>
              <span className={styles.entryIdValue}>{entry.entryId}</span>
            </div>
            <div className={styles.tagGroup}>
              <Tag
                type="teal"
                size="sm"
                className={entry.type === 'ai-pick' ? styles.aiPickTag : styles.fromScratchTag}
              >
                {t(entry.type === 'ai-pick' ? 'filter.subAiPick' : 'filter.subFromScratch')}
              </Tag>
              <Tag type={STATUS_TAG_TYPE[entry.status]} size="sm">
                {t(entry.status)}
              </Tag>
            </div>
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

          <div
            className={`${styles.detailRow} ${entry.type !== 'ai-pick' ? styles.detailRowHidden : ''}`}
          >
            <Bot size={16} className={styles.detailIcon} />
            <div className={styles.detailContent}>
              <span className={styles.detailLabel}>{t('card.aiWord')}</span>
              <span className={styles.detailValue}>{t('card.confidenceWord')}</span>
            </div>
            <div className={styles.confidenceRight}>
              <ConfidenceIcon size={16} className={confidenceIconClass} />
              <span className={styles.confidenceValue}>{entry.aiConfidence}%</span>
            </div>
          </div>
        </div>
      </div>
    </Tile>
  );

  if (studioHref) {
    return (
      <Link href={studioHref} className={styles.cardLink}>
        {card}
      </Link>
    );
  }

  return card;
}
