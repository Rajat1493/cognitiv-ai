'use client';

import { useTranslations } from 'next-intl';
import styles from './Footer.module.scss';

interface FooterProps {
  version: string;
  environment: string;
}

const ENV_LABELS: Record<string, string> = {
  production: 'Production',
  sandbox: 'Sandbox',
  qa: 'QA',
  development: 'Development',
};

export default function Footer({ version, environment }: FooterProps) {
  const t = useTranslations('footer');

  return (
    <footer className={styles.footer}>
      <span className={styles.footerVersion}>BhriguOne Platform v{version}</span>
      <span className={styles.footerDot} aria-hidden="true">
        ·
      </span>
      <span className={styles.footerEnv} data-env={environment}>
        {ENV_LABELS[environment] ?? environment}
      </span>
      <span className={styles.footerDot} aria-hidden="true">
        ·
      </span>
      <span className={styles.footerCompany}>Bhrigu Future Engineered</span>
      <span className={styles.footerSpacer} />
      <button type="button" className={styles.footerLink}>
        {t('help')}
      </button>
    </footer>
  );
}
