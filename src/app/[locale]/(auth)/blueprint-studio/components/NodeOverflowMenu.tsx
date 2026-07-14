'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { OverflowMenuVertical, Copy, Template, ArrowRight, TrashCan } from '@carbon/react/icons';
import { useTranslations } from 'next-intl';

import { useAppSelector } from '@/lib/store/hooks';
import { NODE_CONFIG } from '@/lib/blueprint/nodeConfig';
import type { CanvasNode } from '@/types';
import styles from './NodeOverflowMenu.module.scss';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface NodeOverflowMenuProps {
  node: CanvasNode;
  /** Stub — duplicate is not yet implemented. No-op until feature is ready. */
  onDuplicate: () => void;
  /** Stub — save-as-template is not yet implemented. No-op until feature is ready. */
  onSaveAsTemplate: () => void;
  /** Stub — save-as-fragment is not yet implemented. No-op until feature is ready. */
  onSaveAsFragment: () => void;
  /** Stub — move-to is not yet implemented. No-op until feature is ready. */
  onMoveTo: () => void;
  /** Immediately deletes the node. No confirmation — caller is responsible for any guard logic. */
  onDelete: (e: React.MouseEvent) => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function NodeOverflowMenu({
  node,
  onDuplicate,
  onSaveAsTemplate,
  onSaveAsFragment,
  onMoveTo,
  onDelete,
}: NodeOverflowMenuProps) {
  const t = useTranslations('blueprintStudio');
  const readonly = useAppSelector((s) => s.blueprintStudio.readonly);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setIsOpen(false), []);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        close();
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [isOpen, close]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, close]);

  const handleTrigger = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen((v) => !v);
  };

  const typeLabel = t(NODE_CONFIG[node.type].i18nKey as Parameters<typeof t>[0]);
  const nodeName = node.name || t('nodeNamePlaceholder', { type: typeLabel });

  const isBlueprint = node.type === 'blueprint';

  return (
    <div ref={wrapperRef} className={styles.wrapper}>
      {/* Trigger button */}
      <button
        type="button"
        className={styles.trigger}
        aria-label={t('nodeContextMenuAriaLabel', { name: nodeName })}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={handleTrigger}
      >
        <OverflowMenuVertical size={16} />
      </button>

      {/* Dropdown panel */}
      {isOpen && (
        <div role="menu" className={styles.dropdown}>
          {isBlueprint ? (
            <>
              {/* Save as Template */}
              <button
                role="menuitem"
                type="button"
                className={styles.item}
                onClick={(e) => {
                  e.stopPropagation();
                  close();
                  onSaveAsTemplate();
                }}
              >
                <span className={styles.icon}>
                  <Template size={16} />
                </span>
                <span className={styles.itemText}>{t('nodeActionSaveAsTemplate')}</span>
              </button>

              {/* Delete */}
              {!readonly && (
                <button
                  role="menuitem"
                  type="button"
                  className={`${styles.item} ${styles.itemDivider}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    close();
                    onDelete(e);
                  }}
                >
                  <span className={styles.icon}>
                    <TrashCan size={16} />
                  </span>
                  <span className={styles.itemTextDelete}>{t('nodeActionDelete')}</span>
                </button>
              )}
            </>
          ) : (
            <>
              {/* Duplicate */}
              {!readonly && (
                <button
                  role="menuitem"
                  type="button"
                  className={styles.item}
                  onClick={(e) => {
                    e.stopPropagation();
                    close();
                    onDuplicate();
                  }}
                >
                  <span className={styles.icon}>
                    <Copy size={16} />
                  </span>
                  <span className={styles.itemText}>{t('nodeActionDuplicate')}</span>
                </button>
              )}

              {/* Save as Fragment */}
              <button
                role="menuitem"
                type="button"
                className={`${styles.item} ${styles.itemDivider}`}
                onClick={(e) => {
                  e.stopPropagation();
                  close();
                  onSaveAsFragment();
                }}
              >
                <span className={styles.icon}>
                  <Template size={16} />
                </span>
                <span className={styles.itemTextSecondary}>{t('nodeActionSaveAsFragment')}</span>
              </button>

              {/* Move to */}
              {!readonly && (
                <button
                  role="menuitem"
                  type="button"
                  className={`${styles.item} ${styles.itemDivider}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    close();
                    onMoveTo();
                  }}
                >
                  <span className={styles.icon}>
                    <ArrowRight size={16} />
                  </span>
                  <span className={styles.itemTextSecondary}>{t('nodeActionMoveTo')}</span>
                </button>
              )}

              {/* Delete */}
              {!readonly && (
                <button
                  role="menuitem"
                  type="button"
                  className={`${styles.item} ${styles.itemDivider}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    close();
                    onDelete(e);
                  }}
                >
                  <span className={styles.icon}>
                    <TrashCan size={16} />
                  </span>
                  <span className={styles.itemTextDelete}>{t('nodeActionDelete')}</span>
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
