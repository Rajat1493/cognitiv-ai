'use client';

import { useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ToastType } from '@/components/login/Toast';
import styles from './ForgotPasswordForm.module.scss';

interface ForgotPasswordFormProps {
  onToast: (toast: { type: ToastType; title: string; message: string } | null) => void;
}

export default function ForgotPasswordForm({ onToast }: ForgotPasswordFormProps) {
  const t = useTranslations('login');
  const params = useParams();
  const locale = params.locale as string;

  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      onToast(null);

      if (!email.trim()) return;

      setIsSubmitting(true);

      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });

        if (res.ok) {
          onToast({
            type: 'success',
            title: t('forgotPasswordSuccessTitle'),
            message: t('forgotPasswordSuccessMessage'),
          });
        } else {
          onToast({
            type: 'error',
            title: t('forgotPasswordErrorTitle'),
            message: t('forgotPasswordErrorMessage'),
          });
        }
      } catch {
        onToast({
          type: 'error',
          title: t('forgotPasswordErrorTitle'),
          message: t('forgotPasswordErrorMessage'),
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [email, onToast, t],
  );

  return (
    <form onSubmit={handleSubmit} className={styles.form} noValidate>
      <h1 className={styles.title}>{t('forgotPasswordTitle')}</h1>

      <div className={styles.fieldGroup}>
        <label htmlFor="forgot-email" className={styles.label}>
          {t('emailLabel')}
        </label>
        <div className={styles.inputWrapper}>
          <input
            id="forgot-email"
            type="email"
            className={styles.input}
            placeholder={t('emailPlaceholder')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
      </div>

      <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
        {isSubmitting ? t('submitting') : t('submitButton')}
      </button>

      <a href={`/${locale}/login`} className={styles.helpLink}>
        {t('needHelp')}
      </a>
    </form>
  );
}
