'use client';

import { useEffect } from 'react';

import { Close, ErrorFilled, InformationFilled, WarningFilled } from '@carbon/react/icons';
import { useTranslations } from 'next-intl';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  dismissProcessingNotification,
  dismissSelectNotification,
  dismissSizeErrorNotification,
} from '@/lib/store/slices/uploadedFilesSlice';

import styles from './SmartAuthoringNotifications.module.scss';

/** How long (ms) the size-error notification stays visible before auto-dismissing. */
const SIZE_ERROR_DISMISS_MS = 10_000;

export default function SmartAuthoringNotifications() {
  const t = useTranslations('smartAuthoring');
  const dispatch = useAppDispatch();

  const processingVisible = useAppSelector(
    (state) => state.uploadedFiles.processingNotificationVisible,
  );
  const selectVisible = useAppSelector((state) => state.uploadedFiles.selectNotificationVisible);
  const sizeErrorVisible = useAppSelector(
    (state) => state.uploadedFiles.sizeErrorNotificationVisible,
  );

  useEffect(() => {
    if (!sizeErrorVisible) return undefined;
    const id = setTimeout(() => dispatch(dismissSizeErrorNotification()), SIZE_ERROR_DISMISS_MS);
    return () => clearTimeout(id);
  }, [sizeErrorVisible, dispatch]);

  if (!processingVisible && !selectVisible && !sizeErrorVisible) return null;

  return (
    <div className={styles.wrapper}>
      {selectVisible && (
        <div className={styles.warningNotification}>
          <WarningFilled className={styles.warningIcon} size={20} />
          <div className={styles.notificationContent}>
            <span className={styles.notificationTitle}>{t('notifications.selectTitle')}</span>
            <span className={styles.notificationMessage}>{t('notifications.selectMessage')}</span>
          </div>
          <button
            type="button"
            className={styles.notificationClose}
            aria-label={t('notifications.dismiss')}
            onClick={() => dispatch(dismissSelectNotification())}
          >
            <Close size={16} />
          </button>
        </div>
      )}

      {processingVisible && (
        <div className={styles.infoNotification}>
          <InformationFilled className={styles.infoIcon} size={20} />
          <div className={styles.notificationContent}>
            <span className={styles.notificationTitle}>{t('notifications.processingTitle')}</span>
            <span className={styles.notificationMessage}>
              {t('notifications.processingMessage')}
            </span>
          </div>
          <button
            type="button"
            className={styles.notificationClose}
            aria-label={t('notifications.dismiss')}
            onClick={() => dispatch(dismissProcessingNotification())}
          >
            <Close size={16} />
          </button>
        </div>
      )}

      {sizeErrorVisible && (
        <div className={styles.errorNotification}>
          <ErrorFilled className={styles.errorIcon} size={20} />
          <div className={styles.notificationContent}>
            <span className={styles.notificationTitle}>{t('notifications.errorTitle')}</span>
            <span className={styles.notificationErrorMessage}>
              {t('notifications.sizeErrorMessage')}
            </span>
          </div>
          <button
            type="button"
            className={styles.notificationClose}
            aria-label={t('notifications.dismiss')}
            onClick={() => dispatch(dismissSizeErrorNotification())}
          >
            <Close size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
