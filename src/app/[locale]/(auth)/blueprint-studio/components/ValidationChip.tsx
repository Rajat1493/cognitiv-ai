'use client';

import { Checkmark, ErrorFilled, WarningAltFilled } from '@carbon/react/icons';
import { useTranslations } from 'next-intl';

import type { ValidationState } from '@/types';

import styles from './ValidationChip.module.scss';

interface ValidationChipProps {
  state: ValidationState;
}

export default function ValidationChip({ state }: ValidationChipProps) {
  const t = useTranslations('blueprintStudio');

  if (state === 'none') return null;

  const chipConfig = {
    valid: {
      bg: '#defbe6',
      border: '#198038',
      color: '#198038',
      label: t('validVerified'),
      Icon: Checkmark,
    },
    invalid: {
      bg: '#ffcaca',
      border: '#d64545',
      color: '#d64545',
      label: t('validError'),
      Icon: ErrorFilled,
    },
    warning: {
      bg: '#fef9c3',
      border: '#ca8a04',
      color: '#ca8a04',
      label: t('validWarning'),
      Icon: WarningAltFilled,
    },
  } as const;

  const cfg = chipConfig[state];

  return (
    <span
      className={styles.validationChip}
      style={{ background: cfg.bg, borderColor: cfg.border, color: cfg.color }}
    >
      <cfg.Icon size={12} />
      <span className={styles.validationChipLabel}>{cfg.label}</span>
    </span>
  );
}
