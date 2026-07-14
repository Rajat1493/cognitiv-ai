'use client';

import { useAuth, usePrimaryRole, ROLE_LABELS } from '@/lib/auth';
import { ChevronUp, Logout, UserAvatar } from '@carbon/react/icons';
import { useRef, useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import styles from './Header.module.scss';

export default function UserProfile() {
  const { user, logout } = useAuth();
  const primaryRole = usePrimaryRole();
  const t = useTranslations('header');
  const [isOpen, setIsOpen] = useState(false);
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

  if (!user) return null;

  const roleLabel = primaryRole ? ROLE_LABELS[primaryRole] : '';

  return (
    <div className={styles.userProfile} ref={dropdownRef}>
      <button
        type="button"
        className={styles.userTrigger}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={t('userMenu')}
      >
        <span className={styles.userRoleTag}>
          <span className={styles.userRoleLabel}>{roleLabel}</span>
          <ChevronUp
            size={16}
            className={`${styles.userChevron} ${isOpen ? '' : styles.userChevronClosed}`}
          />
        </span>
        <span className={styles.userAvatar}>
          {user.avatarUrl ? (
            <Image
              src={user.avatarUrl}
              alt={user.name}
              width={24}
              height={24}
              className={styles.userAvatarImg}
            />
          ) : (
            <UserAvatar size={24} />
          )}
        </span>
      </button>
      {isOpen && (
        <div className={styles.userDropdown} role="menu">
          <div className={styles.userDropdownHeader}>
            <span className={styles.userDropdownName}>{user.name}</span>
            <span className={styles.userDropdownEmail}>{user.email}</span>
          </div>
          <hr className={styles.userDropdownDivider} />
          <button
            type="button"
            className={styles.userDropdownItem}
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              logout();
            }}
          >
            <Logout size={16} />
            {t('logout')}
          </button>
        </div>
      )}
    </div>
  );
}
