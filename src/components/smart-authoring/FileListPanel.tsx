'use client';

import { Button } from '@carbon/react';
import {
  ArrowRight,
  CheckmarkFilled,
  Clean,
  Close,
  Filter,
  WarningFilled,
} from '@carbon/react/icons';
import { useTranslations } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { clearFiles, removeFile } from '@/lib/store/slices/uploadedFilesSlice';
import { UPLOAD_DURATION_MS } from './useFileUpload';
import type { UploadStatus, UploadedFile } from '@/types';

import styles from './FileListPanel.module.scss';

type FilterValue = 'all' | UploadStatus;

const FILTER_VALUES: FilterValue[] = ['all', 'failed', 'completed'];
const PAGE_SIZE = 10;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.');
  return dotIndex >= 0 ? filename.slice(dotIndex + 1).toUpperCase() : 'FILE';
}

const FILE_TYPE_COLOR: Record<string, string> = {
  PDF: '#DA1E28',
  DOC: '#0043CE',
  DOCX: '#0043CE',
  XLS: '#198038',
  XLSX: '#198038',
  PPT: '#8A3FFC',
  PPTX: '#8A3FFC',
  CSV: '#198038',
  TXT: '#6f6f6f',
};

function FileTypeBadge({ filename }: { readonly filename: string }) {
  const ext = getFileExtension(filename);
  const color = FILE_TYPE_COLOR[ext] ?? '#6f6f6f';
  // Truncate to 4 chars so it always fits inside the badge rect
  const label = ext.length > 4 ? ext.slice(0, 4) : ext;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="43"
      height="42"
      viewBox="0 0 43 42"
      fill="none"
      aria-label={ext}
      className={styles.fileTypeBadge}
    >
      {/* Document shape */}
      <path
        d="M15.8691 0.961914H28.6963L41.8379 14.1035V35.5859C41.8379 38.2418 39.6842 40.3945 37.0283 40.3945H15.8691C13.2133 40.3944 11.0605 38.2418 11.0605 35.5859V5.77051C11.0607 3.11477 13.2134 0.962018 15.8691 0.961914Z"
        fill="#EEF1F7"
        stroke="#CBD0DC"
        strokeWidth="1.92357"
      />
      {/* Colour band */}
      <rect y="18.2739" width="28.8535" height="16.8312" rx="3.36624" fill={color} />
      {/* File type label */}
      <text
        x="14.4"
        y="27.5"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="white"
        fontSize={label.length > 3 ? '7' : '8'}
        fontWeight="700"
        fontFamily="sans-serif"
        letterSpacing="0.3"
      >
        {label}
      </text>
    </svg>
  );
}

export default function FileListPanel() {
  const t = useTranslations('smartAuthoring');
  const dispatch = useAppDispatch();
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  const files = useAppSelector((state) => state.uploadedFiles.files);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLLIElement>(null);

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? null;
  const hasSelectedCompleted = selectedFile?.status === 'completed';

  const counts: Record<FilterValue, number> = {
    all: files.length,
    pending: files.filter((f) => f.status === 'pending').length,
    failed: files.filter((f) => f.status === 'failed').length,
    completed: files.filter((f) => f.status === 'completed').length,
  };

  const filtered: UploadedFile[] =
    filter === 'all' ? files : files.filter((f) => f.status === filter);

  const visibleFiles = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  // Reset visible count whenever the filter changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filter]);

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filtered.length));
  }, [filtered.length]);

  // IntersectionObserver — load next page when sentinel scrolls into view
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  return (
    <section className={styles.card}>
      <div className={styles.filterBar}>
        <div className={styles.filterLeft}>
          <div className={styles.filterIconWrapper}>
            <Filter size={20} />
          </div>
          <span className={styles.filtersLabel}>{t('filters.label')}</span>
          {FILTER_VALUES.map((value) => {
            const isActive = files.length > 0 && filter === value;
            const pillStyle =
              isActive && value === 'failed'
                ? styles.filterPillFailedSelected
                : isActive && value === 'completed'
                  ? styles.filterPillCompletedSelected
                  : isActive
                    ? styles.filterPillActive
                    : '';
            return (
              <Button
                key={value}
                kind="ghost"
                size="sm"
                className={`${styles.filterPill} ${pillStyle}`}
                onClick={() => setFilter(value)}
              >
                <span>
                  {t(`filters.${value}`)}
                  {files.length > 0 && ` (${counts[value]})`}
                </span>
              </Button>
            );
          })}
        </div>
        <Button
          kind="ghost"
          size="sm"
          disabled={files.length === 0}
          renderIcon={Clean}
          className={styles.clearSession}
          onClick={() => dispatch(clearFiles())}
        >
          {t('clearSession')}
        </Button>
      </div>

      {filtered.length === 0 && (
        <p className={styles.emptyState}>
          {filter !== 'all' && files.length > 0 ? t('noFilesMatchFilter') : t('noFiles')}
        </p>
      )}
      <ul
        className={`${styles.fileList} ${filtered.length > PAGE_SIZE ? styles.fileListCapped : ''}`}
      >
        {visibleFiles.map((file) => (
          <li
            key={file.id}
            className={`${styles.fileItem} ${selectedFileId === file.id ? styles.fileItemSelected : ''}`}
          >
            <button
              type="button"
              className={styles.fileSelectButton}
              aria-pressed={selectedFileId === file.id}
              onClick={() => setSelectedFileId((prev) => (prev === file.id ? null : file.id))}
            >
              <div className={styles.fileLeft}>
                <FileTypeBadge filename={file.name} />
                <div className={styles.fileInfo}>
                  <span className={styles.fileName}>{file.name}</span>
                  <span className={styles.fileSize}>
                    {file.documentDetails
                      ? `${t('fieldsExtracted', { extracted: 36, total: 42 })} · ${formatBytes(file.size)}`
                      : formatBytes(file.size)}
                  </span>
                </div>
              </div>

              <div className={styles.fileRight}>
                {file.status === 'failed' ? (
                  <div className={styles.failedOcr}>
                    <span>{t('failedOcr')}</span>
                    <WarningFilled size={20} />
                  </div>
                ) : (
                  <div className={styles.progressBar}>
                    <div
                      className={`${styles.progressBarFill} ${file.status === 'completed' ? styles.progressBarFillCompleted : ''}`}
                      style={{ animationDuration: `${UPLOAD_DURATION_MS}ms` }}
                    />
                  </div>
                )}
              </div>
            </button>

            {file.status === 'completed' ? (
              <span
                className={styles.completedIndicator}
                aria-label={t('status.completed')}
                role="img"
              >
                <CheckmarkFilled size={20} className={styles.completedIcon} />
              </span>
            ) : (
              <button
                type="button"
                className={styles.removeButton}
                aria-label={t('removeFile', { name: file.name })}
                onClick={() => {
                  if (selectedFileId === file.id) setSelectedFileId(null);
                  dispatch(removeFile(file.id));
                }}
              >
                <Close size={20} />
              </button>
            )}
          </li>
        ))}
        <li ref={sentinelRef} role="presentation" aria-hidden className={styles.sentinel} />
      </ul>

      {files.length > 0 && (
        <Button
          kind="ghost"
          renderIcon={ArrowRight}
          disabled={!hasSelectedCompleted}
          className={`${styles.editBlueprintButton} ${hasSelectedCompleted ? styles.editBlueprintButtonActive : ''}`}
          onClick={() => {
            if (!selectedFile?.schemaRunId || !selectedFile?.documentId) {
              return;
            }
            router.push(
              `/${locale}/blueprint-studio?runId=${encodeURIComponent(selectedFile.schemaRunId)}&documentId=${encodeURIComponent(selectedFile.documentId)}`,
            );
          }}
        >
          {t('editInBlueprintStudio')}
        </Button>
      )}
    </section>
  );
}
