'use client';

import { ChevronDown, Checkmark } from '@carbon/react/icons';
import { useRef, useState, useEffect, useCallback } from 'react';
import styles from './Header.module.scss';

interface Site {
  id: string;
  name: string;
}

const MOCK_SITES: Site[] = [
  { id: '1', name: 'ABC Pharma Boston Manufacturing' },
  { id: '2', name: 'ACME CORP Boston API' },
  { id: '3', name: 'ACME CORP California DS' },
];

export default function SiteSelector() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(['1']));
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const toggleSite = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const selectedSites = MOCK_SITES.filter((s) => selectedIds.has(s.id));

  const triggerLabel =
    selectedSites.length === 0 ? 'Select sites' : selectedSites.map((s) => s.name).join(', ');

  return (
    <div className={styles.siteSelector} ref={dropdownRef}>
      <button
        type="button"
        className={styles.siteTrigger}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className={styles.siteTriggerText}>{triggerLabel}</span>
        <ChevronDown
          size={16}
          className={`${styles.siteChevron} ${isOpen ? styles.siteChevronOpen : ''}`}
        />
      </button>
      {isOpen && (
        <ul
          className={styles.siteDropdown}
          role="listbox"
          aria-label="Select sites"
          aria-multiselectable="true"
        >
          {MOCK_SITES.map((site) => {
            const selected = selectedIds.has(site.id);
            return (
              <li key={site.id} role="option" aria-selected={selected}>
                <button
                  type="button"
                  className={`${styles.siteOption} ${selected ? styles.siteOptionSelected : ''}`}
                  onClick={() => toggleSite(site.id)}
                >
                  <span className={styles.siteOptionLabel}>{site.name}</span>
                  {selected && <Checkmark size={16} className={styles.siteCheckmark} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
