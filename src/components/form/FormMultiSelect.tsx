'use client';

import { useState, useCallback } from 'react';
import type React from 'react';
import { MultiSelect } from '@carbon/react';
import { Close } from '@carbon/react/icons';
import styles from '@/styles/components/form/FormMultiSelect.module.scss';
import type { SelectOption } from '@/types/blueprint/propertyPanel';

interface Props {
  id: string;
  label: React.ReactNode;
  value?: string[];
  options?: SelectOption[];
  disabled?: boolean;
  onChange?: (value: string[]) => void;
}

export default function FormMultiSelect({
  id,
  label,
  value = [],
  options = [],
  disabled,
  onChange,
}: Props) {
  const items = options.map((o) => ({ id: o.value, label: o.label }));
  const initialSelected = items.filter((item) => value.includes(item.id));
  const [selectedItems, setSelectedItems] = useState(initialSelected);
  const [dropdownKey, setDropdownKey] = useState(0);

  const handleChange = useCallback(
    (newSelected: { id: string; label: string }[]) => {
      setSelectedItems(newSelected);
      onChange?.(newSelected.map((i) => i.id));
    },
    [onChange],
  );

  const removeItem = useCallback(
    (itemId: string) => {
      const updated = selectedItems.filter((i) => i.id !== itemId);
      setSelectedItems(updated);
      onChange?.(updated.map((i) => i.id));
      // Force MultiSelect remount so its internal checkbox state stays in sync
      setDropdownKey((k) => k + 1);
    },
    [selectedItems, onChange],
  );

  const placeholderLabel = selectedItems.length > 0 ? `${selectedItems.length} selected` : '';

  return (
    <div className={styles.wrap}>
      <MultiSelect
        key={dropdownKey}
        id={id}
        label={placeholderLabel}
        titleText={label}
        items={items}
        itemToString={(item) => item?.label ?? ''}
        initialSelectedItems={selectedItems}
        disabled={disabled}
        onChange={({ selectedItems: updated }) =>
          handleChange((updated ?? []) as { id: string; label: string }[])
        }
      />
      {selectedItems.length > 0 && (
        <div className={styles.tagRow}>
          {selectedItems.map((item) => (
            <span key={item.id} className={styles.tag}>
              <span className={styles.tagText}>{item.label}</span>
              {!disabled && (
                <button
                  type="button"
                  className={styles.tagRemove}
                  aria-label={`Remove ${item.label}`}
                  onClick={() => removeItem(item.id)}
                >
                  <Close size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
