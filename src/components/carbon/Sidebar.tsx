'use client';

import { useState } from 'react';
import { ChevronDown, Help } from '@carbon/react/icons';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { useFilteredNavigation, useActiveNavItem } from '@/lib/navigation';
import type { NavItem } from '@/lib/navigation/types';
import styles from './Sidebar.module.scss';

export default function Sidebar() {
  const t = useTranslations('nav');
  const params = useParams();
  const locale = params.locale as string;
  const navItems = useFilteredNavigation();
  const activeNav = useActiveNavItem();

  return (
    <nav className={styles.container} aria-label={t('ariaLabel')}>
      <div className={styles.inner}>
        {/* ── Top navigation ── */}
        <div className={styles.navTop}>
          {navItems.map((item) => (
            <TopNavItemGroup
              key={item.id}
              item={item}
              locale={locale}
              isActive={activeNav.parentId === item.id}
              activeChildId={activeNav.childId}
              t={t}
            />
          ))}
        </div>

        {/* ── Bottom section ── */}
        <div className={styles.navBottom}>
          <button type="button" className={styles.helpItem}>
            <Help size={16} aria-hidden="true" />
            <span className={styles.itemLabel}>{t('help')}</span>
          </button>

          <div className={styles.versionInfo}>
            <p>
              {t('platformName')}
              <br />
              {t('platformTagline')}
            </p>
          </div>
        </div>
      </div>
    </nav>
  );
}

// =============================================================================
// Top-level nav item (with optional collapsible children)
// =============================================================================

interface TopNavItemGroupProps {
  item: NavItem;
  locale: string;
  isActive: boolean;
  activeChildId: string | null;
  t: ReturnType<typeof useTranslations>;
}

function TopNavItemGroup({ item, locale, isActive, activeChildId, t }: TopNavItemGroupProps) {
  const hasChildren = Boolean(item.children?.length);
  // Start expanded when the parent section is active (a child route is current)
  const [isExpanded, setIsExpanded] = useState(isActive);
  const Icon = item.icon;

  if (hasChildren) {
    return (
      <>
        <button
          type="button"
          className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
        >
          <Icon size={16} aria-hidden="true" />
          <span className={`${styles.itemLabel} ${isActive ? styles.itemLabelActive : ''}`}>
            {t(item.labelKey)}
          </span>
          <ChevronDown size={16} className={styles.chevron} aria-hidden="true" />
        </button>
        {isExpanded && (
          <div className={styles.subItems}>
            {(item.children ?? []).map((child) => (
              <SubNavLink
                key={child.id}
                item={child}
                locale={locale}
                isActive={activeChildId === child.id}
                t={t}
              />
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <Link
      href={`/${locale}${item.href}`}
      className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
    >
      <Icon size={16} aria-hidden="true" />
      <span className={`${styles.itemLabel} ${isActive ? styles.itemLabelActive : ''}`}>
        {t(item.labelKey)}
      </span>
      <ChevronDown
        size={16}
        className={`${styles.chevron} ${styles.chevronHidden}`}
        aria-hidden="true"
      />
    </Link>
  );
}

// =============================================================================
// Sub-item link
// =============================================================================

interface SubNavLinkProps {
  item: NavItem;
  locale: string;
  isActive: boolean;
  t: ReturnType<typeof useTranslations>;
}

function SubNavLink({ item, locale, isActive, t }: SubNavLinkProps) {
  return (
    <Link
      href={`/${locale}${item.href}`}
      className={`${styles.subItem} ${isActive ? styles.subItemSelected : ''}`}
    >
      <div className={styles.subItemInner}>
        <span className={styles.subItemLabel}>{t(item.labelKey)}</span>
      </div>
    </Link>
  );
}
