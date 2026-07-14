'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronRight } from '@carbon/react/icons';
import type { CarbonIconType } from '@carbon/react/icons';

import styles from './ActionsMenu.module.scss';

export interface ActionItem {
  label: string;
  icon?: CarbonIconType;
  onClick: () => void;
  hasSubmenu?: boolean;
  hidden?: boolean;
}

export interface ActionsMenuProps {
  label: string;
  groups: ActionItem[][];
}

export default function ActionsMenu({ label, groups }: ActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close when the user clicks outside the wrapper
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutsideClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Flatten groups into a single list — the divider styling is handled via CSS
  const flatItems = groups.flat();

  return (
    <div ref={wrapperRef} className={styles.wrapper}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <span>{label}</span>
        <ChevronDown size={16} />
      </button>

      {isOpen && (
        <div className={styles.dropdown} role="menu">
          {flatItems
            .filter((item) => !item.hidden)
            .map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  className={styles.item}
                  onClick={() => {
                    item.onClick();
                    setIsOpen(false);
                  }}
                >
                  <span className={styles.itemIcon}>{Icon && <Icon size={16} />}</span>
                  <span className={styles.itemLabel}>{item.label}</span>
                  {item.hasSubmenu && (
                    <span className={styles.submenuIcon}>
                      <ChevronRight size={16} />
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
}
