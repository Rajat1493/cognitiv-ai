'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { initNodes } from '@/lib/store/slices/blueprintStudioSlice';
import type { CanvasNode } from '@/types';

import styles from './CanvasCodeEditor.module.scss';

// ---------------------------------------------------------------------------
// CanvasCodeEditor — editable JSON textarea shown when viewMode === 'code'
// ---------------------------------------------------------------------------

/**
 * Minimal structural check: verifies the parsed value is an array where every
 * element has the required CanvasNode fields (id, type, name, parentId, order).
 */
function assertNodeArray(value: unknown): asserts value is CanvasNode[] {
  if (!Array.isArray(value)) {
    throw new Error('Root value must be a JSON array of nodes.');
  }
  for (let i = 0; i < value.length; i++) {
    const node = value[i] as Record<string, unknown>;
    if (typeof node !== 'object' || node === null) {
      throw new Error(`Element at index ${i} is not an object.`);
    }
    if (typeof node.id !== 'string') {
      throw new Error(`Node at index ${i} is missing a string "id".`);
    }
    if (typeof node.type !== 'string') {
      throw new Error(`Node at index ${i} is missing a string "type".`);
    }
    if (typeof node.name !== 'string') {
      throw new Error(`Node at index ${i} is missing a string "name".`);
    }
    if (node.parentId !== null && typeof node.parentId !== 'string') {
      throw new Error(`Node at index ${i}: "parentId" must be a string or null.`);
    }
    if (typeof node.order !== 'number') {
      throw new Error(`Node at index ${i} is missing a numeric "order".`);
    }
  }
}

export default function CanvasCodeEditor() {
  const t = useTranslations('blueprintStudio');
  const dispatch = useAppDispatch();
  const nodes = useAppSelector((state) => state.blueprintStudio.nodes);
  const readonly = useAppSelector((s) => s.blueprintStudio.readonly);

  // Local editor text — starts as the current nodes serialised
  const [code, setCode] = useState(() => JSON.stringify(nodes, null, 2));
  const [parseError, setParseError] = useState<string | null>(null);
  // Track whether the user has unsaved edits relative to the Redux state
  const [isDirty, setIsDirty] = useState(false);

  // Keep a stable reference to the Redux nodes so we can detect external changes
  const lastSyncedRef = useRef(nodes);

  // Sync textarea when nodes change from an external action (e.g. schema
  // ingestion on mount) but only if the user hasn't started editing.
  useEffect(() => {
    if (nodes !== lastSyncedRef.current && !isDirty) {
      setCode(JSON.stringify(nodes, null, 2));
      lastSyncedRef.current = nodes;
    }
  }, [nodes, isDirty]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCode(e.target.value);
    setParseError(null);
    setIsDirty(true);
  }, []);

  const handleApply = useCallback(() => {
    try {
      const parsed: unknown = JSON.parse(code);
      assertNodeArray(parsed);
      dispatch(initNodes(parsed));
      setParseError(null);
      setIsDirty(false);
      lastSyncedRef.current = parsed;
    } catch (err) {
      setParseError(err instanceof Error ? err.message : String(err));
    }
  }, [code, dispatch]);

  const handleReset = useCallback(() => {
    const json = JSON.stringify(nodes, null, 2);
    setCode(json);
    setParseError(null);
    setIsDirty(false);
    lastSyncedRef.current = nodes;
  }, [nodes]);

  // Allow keyboard shortcut: Ctrl/Cmd + Enter → Apply
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleApply();
      }
    },
    [handleApply],
  );

  return (
    <div className={styles.codeEditor}>
      {!readonly && (
        <div className={styles.codeEditorHeader}>
          <span className={styles.codeEditorHelp}>{t('codeEditorHelp')}</span>
          <div className={styles.codeEditorActions}>
            {isDirty && (
              <button type="button" className={styles.resetBtn} onClick={handleReset}>
                {t('codeEditorReset')}
              </button>
            )}
            <button
              type="button"
              className={styles.applyBtn}
              onClick={handleApply}
              disabled={!isDirty}
            >
              {t('codeEditorApply')}
            </button>
          </div>
        </div>
      )}

      <div className={styles.textareaWrap}>
        <textarea
          className={`${styles.codeTextarea} ${parseError ? styles.codeTextareaError : ''}`}
          value={code}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label={t('ariaCodeEditor')}
          aria-describedby={parseError ? 'code-editor-error' : undefined}
          readOnly={readonly}
        />
      </div>

      {parseError && (
        <div id="code-editor-error" className={styles.codeEditorError} role="alert">
          <span className={styles.codeEditorErrorLabel}>{t('codeEditorErrorLabel')}: </span>
          {parseError}
        </div>
      )}
    </div>
  );
}
