'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import type React from 'react';
import {
  Settings,
  WarningAlt,
  Checkmark,
  DataBase,
  Time,
  Locked,
  NotificationNew,
  Activity,
  ChevronDown,
} from '@carbon/react/icons';

import { ICON_OPTIONS } from '@/lib/blueprint/nodeConfig';
import styles from '@/styles/components/form/FormIconPicker.module.scss';

const ICON_MAP: Record<string, React.ComponentType<{ size?: number }>> = {
  settings: Settings,
  warning: WarningAlt,
  checkmark: Checkmark,
  data: DataBase,
  time: Time,
  locked: Locked,
  notification: NotificationNew,
  activity: Activity,
};

interface Props {
  id: string;
  label: string;
  value?: string;
  disabled?: boolean;
  description?: string;
  onChange?: (value: string) => void;
}

export default function FormIconPicker({
  id,
  label,
  value,
  disabled,
  description,
  onChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const select = useCallback(
    (iconId: string) => {
      onChange?.(iconId);
      setOpen(false);
    },
    [onChange],
  );

  const selected = ICON_OPTIONS.find((o) => o.id === value);
  const SelectedIcon = selected ? ICON_MAP[selected.id] : null;

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`${styles.trigger}${open ? ` ${styles.triggerOpen}` : ''}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.triggerValue}>
          {selected ? (
            <>
              {SelectedIcon && <SelectedIcon size={16} />}
              <span>Icon</span>
            </>
          ) : (
            <span className={styles.placeholder}>Icon</span>
          )}
        </span>
        <ChevronDown
          size={16}
          className={`${styles.chevron}${open ? ` ${styles.chevronOpen}` : ''}`}
        />
      </button>

      {open && (
        <ul className={styles.dropdown} role="listbox" aria-label={label}>
          {ICON_OPTIONS.map((icon) => {
            const CarbonIcon = ICON_MAP[icon.id];
            const isSelected = icon.id === value;
            return (
              <li key={icon.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`${styles.option}${isSelected ? ` ${styles.optionSelected}` : ''}`}
                  onClick={() => select(icon.id)}
                >
                  {CarbonIcon && <CarbonIcon size={16} />}
                  <span>{icon.label}</span>
                  {isSelected && <Checkmark size={14} className={styles.optionCheck} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
