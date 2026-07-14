'use client';

import { Select, SelectItem } from '@carbon/react';
import type React from 'react';
import styles from '@/styles/components/form/FormSelect.module.scss';

export { SelectItem };

type Props = React.ComponentPropsWithoutRef<typeof Select> & {
  required?: boolean;
  active?: boolean;
};

export default function FormSelect({ required, active, labelText, children, ...rest }: Props) {
  const label = required ? (
    <>
      {labelText} <span className={styles.req}>*</span>
    </>
  ) : (
    labelText
  );
  return (
    <div className={`${styles.wrap}${active ? ` ${styles.active}` : ''}`}>
      <Select labelText={label} {...rest}>
        {children}
      </Select>
    </div>
  );
}
