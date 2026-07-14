'use client';

import { Toggle } from '@carbon/react';
import type React from 'react';
import InfoIcon from './InfoIcon';
import styles from '@/styles/components/form/FormToggleRow.module.scss';

type Props = React.ComponentPropsWithoutRef<typeof Toggle> & {
  label: string;
  description?: string;
};

export default function FormToggleRow({ label, description, ...rest }: Props) {
  return (
    <div className={styles.row}>
      <span className={styles.label}>
        {label}
        {description && <InfoIcon description={description} />}
      </span>
      <Toggle size="sm" labelText="" aria-label={label} {...rest} hideLabel />
    </div>
  );
}
