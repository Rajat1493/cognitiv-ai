'use client';

import { useParams, useRouter } from 'next/navigation';

import { Button } from '@carbon/react';
import { IbmWatsonStudio } from '@carbon/react/icons';

import styles from './LaunchBlueprintButton.module.scss';

interface LaunchBlueprintButtonProps {
  readonly label: string;
}

export default function LaunchBlueprintButton({ label }: LaunchBlueprintButtonProps) {
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;

  return (
    <Button
      kind="tertiary"
      className={styles.button}
      onClick={() => router.push(`/${locale}/blueprint-studio`)}
    >
      {label}
      <IbmWatsonStudio size={16} className={styles.icon} aria-hidden="true" />
    </Button>
  );
}
