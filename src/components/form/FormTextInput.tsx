'use client';

import { TextInput } from '@carbon/react';
import type React from 'react';
import styles from '@/styles/components/form/FormTextInput.module.scss';

type Props = React.ComponentPropsWithoutRef<typeof TextInput> & { required?: boolean };

export default function FormTextInput({ required, labelText, ...rest }: Props) {
  const label = required ? (
    <>
      {labelText} <span className={styles.req}>*</span>
    </>
  ) : (
    labelText
  );
  return (
    <div className={styles.wrap}>
      <TextInput labelText={label} {...rest} />
    </div>
  );
}
