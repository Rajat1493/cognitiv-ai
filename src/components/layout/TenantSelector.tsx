'use client';

import { useAuth } from '@/lib/auth';
import { ChevronDown } from '@carbon/react/icons';
import { useRef, useState, useEffect } from 'react';
import styles from './Header.module.scss';

export default function TenantSelector() {
  const { user, currentTenant, switchTenant } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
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

  if (!user || !currentTenant) return null;

  const tenants = user.tenants.map((t) => t.tenant);

  // Don't show selector if user has only one tenant
  if (tenants.length <= 1) {
    return <span className={styles.tenantName}>{currentTenant.name}</span>;
  }

  return (
    <div className={styles.tenantSelector} ref={dropdownRef}>
      <button
        type="button"
        className={styles.tenantTrigger}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className={styles.tenantName}>{currentTenant.name}</span>
        <ChevronDown
          size={16}
          className={`${styles.tenantChevron} ${isOpen ? styles.tenantChevronOpen : ''}`}
        />
      </button>
      {isOpen && (
        <ul className={styles.tenantDropdown} role="listbox" aria-label="Select tenant">
          {tenants.map((tenant) => (
            <li key={tenant.id} role="option" aria-selected={tenant.id === currentTenant.id}>
              <button
                type="button"
                className={`${styles.tenantOption} ${tenant.id === currentTenant.id ? styles.tenantOptionActive : ''}`}
                onClick={() => {
                  switchTenant(tenant.id);
                  setIsOpen(false);
                }}
              >
                {tenant.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
