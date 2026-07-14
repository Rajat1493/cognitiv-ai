'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import React from 'react';
import {
  TextBold,
  TextItalic,
  TextUnderline,
  ListBulleted,
  ListNumbered,
  Link as LinkIcon,
} from '@carbon/react/icons';
import { useTranslations } from 'next-intl';
import InfoIcon from './InfoIcon';
import styles from '@/styles/components/form/FormRichText.module.scss';

// =============================================================================
// Props
// =============================================================================

interface Props {
  id: string;
  labelText: string;
  value?: string;
  disabled?: boolean;
  required?: boolean;
  description?: string;
  onChange?: (value: string) => void;
}

// =============================================================================
// Toolbar config
// =============================================================================

type FormatCommand = 'bold' | 'italic' | 'underline' | 'insertUnorderedList' | 'insertOrderedList';

interface ToolbarItem {
  cmd: FormatCommand;
  i18nKey: string;
  Icon: React.ComponentType<{ size?: number }>;
}

const FORMAT_ITEMS: ToolbarItem[] = [
  { cmd: 'bold', i18nKey: 'toolbar.bold', Icon: TextBold },
  { cmd: 'italic', i18nKey: 'toolbar.italic', Icon: TextItalic },
  { cmd: 'underline', i18nKey: 'toolbar.underline', Icon: TextUnderline },
  { cmd: 'insertUnorderedList', i18nKey: 'toolbar.bulletList', Icon: ListBulleted },
  { cmd: 'insertOrderedList', i18nKey: 'toolbar.numberedList', Icon: ListNumbered },
];

// =============================================================================
// Component
// =============================================================================

export default function FormRichText({
  id,
  labelText,
  value = '',
  disabled = false,
  required = false,
  description,
  onChange,
}: Props) {
  const t = useTranslations('richText');
  const editorRef = useRef<HTMLDivElement>(null);
  const isInternalChange = useRef(false);
  const savedRangeRef = useRef<Range | null>(null);

  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set());
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const linkInputRef = useRef<HTMLInputElement>(null);

  // ── Sync external value → DOM (only if we're not the source of the change) ─
  useEffect(() => {
    const el = editorRef.current;
    if (!el || isInternalChange.current) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value;
    }
  }, [value]);

  // ── Active format detection ────────────────────────────────────────────────
  const updateActiveFormats = useCallback(() => {
    const active = new Set<string>();
    for (const item of FORMAT_ITEMS) {
      try {
        if (document.queryCommandState(item.cmd)) active.add(item.cmd);
      } catch {
        // ignore unsupported commands
      }
    }
    setActiveFormats(active);
  }, []);

  // ── Editor handlers ────────────────────────────────────────────────────────
  const handleInput = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    isInternalChange.current = true;
    onChange?.(el.innerHTML);
    setTimeout(() => {
      isInternalChange.current = false;
    }, 0);
    updateActiveFormats();
  }, [onChange, updateActiveFormats]);

  const handleKeyUp = useCallback(() => updateActiveFormats(), [updateActiveFormats]);
  const handleMouseUp = useCallback(() => updateActiveFormats(), [updateActiveFormats]);

  // ── Toolbar format apply ────────────────────────────────────────────────────
  const applyFormat = useCallback(
    (cmd: FormatCommand) => {
      editorRef.current?.focus();
      document.execCommand(cmd, false);
      handleInput();
    },
    [handleInput],
  );

  const handleToolbarMouseDown = useCallback(
    (e: React.MouseEvent, cmd: FormatCommand) => {
      e.preventDefault(); // keep editor selection intact
      applyFormat(cmd);
    },
    [applyFormat],
  );

  // ── Link insertion ─────────────────────────────────────────────────────────
  const handleLinkMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    // Save selection before the input steals focus
    const sel = window.getSelection();
    savedRangeRef.current = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;

    // Pre-fill with the href of the nearest <a> ancestor (if any)
    let existingHref = '';
    if (sel && sel.rangeCount > 0) {
      const node = sel.getRangeAt(0).startContainer;
      const anchor = (
        node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as Element)
      )?.closest('a');
      existingHref = anchor?.getAttribute('href') ?? '';
    }

    setLinkUrl(existingHref);
    setLinkOpen(true);
    requestAnimationFrame(() => {
      const input = linkInputRef.current;
      if (!input) return;
      input.focus();
      input.select();
    });
  }, []);

  const confirmLink = useCallback(() => {
    const url = linkUrl.trim();
    if (!url) {
      setLinkOpen(false);
      return;
    }
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
    document.execCommand('createLink', false, url);
    setLinkOpen(false);
    editorRef.current?.focus();
    onChange?.(editorRef.current?.innerHTML ?? '');
  }, [linkUrl, onChange]);

  const cancelLink = useCallback(() => {
    setLinkOpen(false);
    editorRef.current?.focus();
  }, []);

  const handleLinkKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmLink();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelLink();
      }
    },
    [confirmLink, cancelLink],
  );

  // ── Paste — strip to plain text to avoid style bleed ─────────────────────
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
  }, []);

  return (
    <div className={styles.wrap}>
      <label htmlFor={id} className={styles.label}>
        {labelText}
        {required && <span className={styles.req}> *</span>}
        {description && <InfoIcon description={description} />}
      </label>

      <div className={`${styles.editorWrap}${disabled ? ` ${styles.editorDisabled}` : ''}`}>
        {/* Toolbar */}
        <div className={styles.toolbar} role="toolbar" aria-label={t('toolbar.ariaLabel')}>
          {FORMAT_ITEMS.map((item, idx) => {
            const showSep = idx === 2; // separator after Underline
            return (
              <React.Fragment key={item.cmd}>
                {showSep && <span className={styles.separator} aria-hidden="true" />}
                <button
                  type="button"
                  title={t(item.i18nKey)}
                  aria-label={t(item.i18nKey)}
                  aria-pressed={activeFormats.has(item.cmd)}
                  className={`${styles.toolbarBtn}${activeFormats.has(item.cmd) ? ` ${styles.active}` : ''}`}
                  onMouseDown={(e) => handleToolbarMouseDown(e, item.cmd)}
                  disabled={disabled}
                >
                  <item.Icon size={16} />
                </button>
              </React.Fragment>
            );
          })}
          <span className={styles.separator} aria-hidden="true" />
          <button
            type="button"
            title={t('toolbar.link')}
            aria-label={t('toolbar.link')}
            className={styles.toolbarBtn}
            onMouseDown={handleLinkMouseDown}
            disabled={disabled}
          >
            <LinkIcon size={16} />
          </button>
        </div>

        {/* Editor surface */}
        <div
          ref={editorRef}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-label={labelText}
          tabIndex={disabled ? -1 : 0}
          contentEditable={!disabled}
          suppressContentEditableWarning
          className={styles.content}
          data-placeholder={t('placeholder')}
          onInput={handleInput}
          onKeyUp={handleKeyUp}
          onMouseUp={handleMouseUp}
          onPaste={handlePaste}
        />

        {/* Link popover */}
        {linkOpen && (
          <div className={styles.linkPopover} role="group" aria-label={t('link.ariaLabel')}>
            <input
              ref={linkInputRef}
              type="url"
              className={styles.linkInput}
              placeholder={t('link.placeholder')}
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={handleLinkKeyDown}
            />
            <button type="button" className={styles.linkConfirm} onClick={confirmLink}>
              {t('link.confirm')}
            </button>
            <button type="button" className={styles.linkCancel} onClick={cancelLink}>
              {t('link.cancel')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
