'use client';

import styles from './Header.module.scss';

const ENV_LABELS: Record<string, string> = {
  production: 'Production',
  sandbox: 'Sandbox',
  qa: 'QA',
  development: 'Development',
};

interface EnvironmentTagProps {
  environment: string;
}

export default function EnvironmentTag({ environment }: EnvironmentTagProps) {
  const label = ENV_LABELS[environment] ?? environment;

  return (
    <span className={styles.envTag} data-env={environment}>
      {label}
    </span>
  );
}
