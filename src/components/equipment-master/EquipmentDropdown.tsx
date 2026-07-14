'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronDown, Checkmark } from '@carbon/react/icons';

import styles from './EquipmentDropdown.module.scss';

export interface DropdownItem {
  readonly id: string;
  readonly text: string;
}

interface SingleSelectProps<T extends DropdownItem> {
  readonly id: string;
  readonly label: string;
  readonly items: readonly T[];
  readonly multiSelect?: false;
  readonly selectedItem: T;
  readonly selectedItems?: never;
  readonly onChange: (item: T) => void;
  readonly onMultiChange?: never;
}

interface MultiSelectProps<T extends DropdownItem> {
  readonly id: string;
  readonly label: string;
  readonly items: readonly T[];
  readonly multiSelect: true;
  readonly selectedItems: readonly T[];
  readonly selectedItem?: never;
  readonly onMultiChange: (items: T[]) => void;
  readonly onChange?: never;
}

type EquipmentDropdownProps<T extends DropdownItem> = SingleSelectProps<T> | MultiSelectProps<T>;

export default function EquipmentDropdown<T extends DropdownItem>(props: EquipmentDropdownProps<T>) {
  const { id, label, items, multiSelect } = props;
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        close();
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, close]);

  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    if (open) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [open, close]);

  const selectedIds = new Set(
    multiSelect
      ? props.selectedItems.map((i) => i.id)
      : [props.selectedItem.id],
  );

  const triggerText = multiSelect
    ? props.selectedItems.length === 0
      ? label
      : props.selectedItems.length === 1
        ? props.selectedItems[0].text
        : `${props.selectedItems.length} selected`
    : props.selectedItem.text;

  function handleItemClick(item: T) {
    if (multiSelect) {
      const current = props.selectedItems as T[];
      const exists = current.some((i) => i.id === item.id);
      const next = exists ? current.filter((i) => i.id !== item.id) : [...current, item];
      props.onMultiChange(next);
    } else {
      props.onChange(item);
      close();
    }
  }

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        type="button"
        id={id}
        className={styles.trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={styles.triggerLabel}>{triggerText}</span>
        <ChevronDown
          size={16}
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
        />
      </button>

      {open && (
        <ul className={styles.menu} role="listbox" aria-labelledby={id} aria-multiselectable={multiSelect || undefined}>
          {items.map((item) => {
            const isSelected = selectedIds.has(item.id);
            return (
              <li key={item.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`${styles.menuItem} ${isSelected ? styles.menuItemSelected : ''}`}
                  onClick={() => handleItemClick(item)}
                >
                  <span>{item.text}</span>
                  {multiSelect && isSelected && <Checkmark size={16} className={styles.checkIcon} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
