'use client';

import { Close, WarningAlt, CheckmarkFilled, ErrorFilled } from '@carbon/react/icons';
import styles from './Toast.module.scss';

export type ToastType = 'warning' | 'success' | 'error';

interface ToastProps {
  type: ToastType;
  title: string;
  message: string;
  onClose: () => void;
}

const iconMap = {
  warning: WarningAlt,
  success: CheckmarkFilled,
  error: ErrorFilled,
};

export default function Toast({ type, title, message, onClose }: ToastProps) {
  const Icon = iconMap[type];

  return (
    <div className={`${styles.toast} ${styles[type]}`} role="alert">
      <span className={styles.icon}>
        <Icon size={20} />
      </span>
      <span className={styles.content}>
        <strong className={styles.title}>{title}</strong>{' '}
        <span className={styles.message}>{message}</span>
      </span>
      <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
        <Close size={16} />
      </button>
    </div>
  );
}
