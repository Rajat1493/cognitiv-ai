'use client';

import { Button } from '@carbon/react';
import { Scan, Upload } from '@carbon/react/icons';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';

import { ACCEPTED_FILE_EXTENSIONS, useFileUpload } from './useFileUpload';
import styles from './ScanExtractPanel.module.scss';

export default function ScanExtractPanel() {
  const t = useTranslations('smartAuthoring');
  const { handleFiles } = useFileUpload();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      handleFiles(Array.from(e.dataTransfer.files));
    },
    [handleFiles],
  );

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        handleFiles(Array.from(e.target.files));
        if (inputRef.current) {
          inputRef.current.value = '';
        }
      }
    },
    [handleFiles],
  );

  const openFilePicker = useCallback(() => {
    inputRef.current?.click();
  }, []);

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <h2 className={styles.title}>{t('scanExtract')}</h2>
      </div>

      <section
        className={`${styles.dropZone} ${isDragOver ? styles.dropZoneDragOver : ''}`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        aria-label={t('dragDrop')}
      >
        <Upload className={styles.icon} size={24} />
        <div className={styles.dropText}>
          <p className={styles.dropLabel}>{t('dragDrop')}</p>
          <p className={styles.dropSubLabel}>{t('maxFileSize')}</p>
        </div>
      </section>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_FILE_EXTENSIONS}
        className={styles.fileInput}
        onChange={onInputChange}
        aria-hidden="true"
        tabIndex={-1}
      />

      <Button
        kind="tertiary"
        renderIcon={Scan}
        className={styles.uploadButton}
        onClick={openFilePicker}
      >
        {t('uploadFiles')}
      </Button>
    </section>
  );
}
