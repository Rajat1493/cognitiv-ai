'use client';

import { Checkbox } from '@carbon/react';
import type React from 'react';
import styles from '@/styles/components/form/FormCheckbox.module.scss';

type Props = React.ComponentPropsWithoutRef<typeof Checkbox>;

export default function FormCheckbox({ ...rest }: Props) {
  return (
    <div className={styles.wrap}>
      <Checkbox {...rest} />
    </div>
  );
}
