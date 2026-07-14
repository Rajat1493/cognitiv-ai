'use client';

import { useTranslations } from 'next-intl';
import styles from './CancelForm.module.scss';
import { TextArea } from '@carbon/react';
import { useState } from 'react';
import type { ChangeEvent } from 'react';

interface CancelFormProps {
  onChange: (data: { comments: string }, isValid: boolean) => void;
}

export default function CancelForm({ onChange }: CancelFormProps) {
  const t = useTranslations('blueprintStudio');
  const [isTouched, setIsTouched] = useState(false);
  const [isValid, setIsValid] = useState(false);
  const [value, setValue] = useState('');

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const newIsValid = newValue.length >= 20;
    setValue(newValue);
    setIsValid(newIsValid);
    onChange({ comments: newValue }, newIsValid);
  };

  const handleBlur = () => {
    setIsTouched(true);
  };

  return (
    <>
      <p className={styles.headline}>{t('cancelForm.headline')}</p>
      <TextArea
        id="cancel-comments"
        className={styles.commentsTextArea}
        labelText={t('cancelForm.label')}
        placeholder={t('cancelForm.placeholder')}
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        invalid={isTouched && !isValid}
        invalidText={t('cancelForm.validation')}
      />
    </>
  );
}
