'use client';

import { TextArea } from '@carbon/react';
import type React from 'react';
import styles from '@/styles/components/form/FormTextArea.module.scss';

type Props = React.ComponentPropsWithoutRef<typeof TextArea> & { required?: boolean };

export default function FormTextArea({ required, labelText, ...rest }: Props) {
  const label = required ? (
    <>
      {labelText} <span className={styles.req}>*</span>
    </>
  ) : (
    labelText
  );
  return (
    <div className={styles.wrap}>
      <TextArea labelText={label} {...rest} />
    </div>
  );
}
