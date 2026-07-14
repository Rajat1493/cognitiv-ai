'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Information } from '@carbon/react/icons';
import { Tooltip } from '@carbon/react';
import styles from './LoginForm.module.scss';

export default function LoginForm() {
  const t = useTranslations('login');
  const params = useParams();
  const locale = params.locale as string;

  const [environment, setEnvironment] = useState('production');

  // Build Auth0 login URL with returnTo parameter
  const loginUrl = `/auth/login?returnTo=/${locale}/dashboard`;

  return (
    <div className={styles.form}>
      <h1 className={styles.title}>{t('title')}</h1>

      {/* Environment selector */}
      <div className={styles.fieldGroup}>
        <div className={styles.labelRow}>
          <label htmlFor="login-env" className={styles.label}>
            {t('environmentLabel')}
          </label>
          <Tooltip label={t('environmentTooltip')} align="top">
            <button
              type="button"
              className={styles.infoButton}
              aria-label={t('environmentTooltip')}
            >
              <Information size={16} />
            </button>
          </Tooltip>
        </div>
        <div className={styles.inputWrapper}>
          <select
            id="login-env"
            className={styles.select}
            value={environment}
            onChange={(e) => setEnvironment(e.target.value)}
          >
            <option value="production">{t('envProduction')}</option>
            <option value="sandbox">{t('envSandbox')}</option>
            <option value="qa">{t('envQa')}</option>
            <option value="development">{t('envDevelopment')}</option>
          </select>
        </div>
      </div>

      {/* Login button — redirects to Auth0 */}
      <a href={loginUrl} className={styles.submitButton}>
        <span className={styles.submitButtonInner}>{t('loginButton')}</span>
      </a>

      {/* Need help */}
      <button type="button" className={styles.helpLink}>
        {t('needHelp')}
      </button>
    </div>
  );
}
