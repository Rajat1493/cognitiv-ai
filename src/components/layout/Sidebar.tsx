'use client';

import { useState, useCallback } from 'react';
import { Help, ChevronDown, Checkmark } from '@carbon/react/icons';
import { Tooltip } from '@carbon/react';
import { useTranslations } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';
import { useFilteredNavigation, useActiveNavItem, type NavItem } from '@/lib/navigation';
import styles from './Sidebar.module.scss';

interface SidebarProps {
  collapsed: boolean;
  version: string;
}

export default function Sidebar({ collapsed, version }: SidebarProps) {
  const t = useTranslations('nav');
  const navItems = useFilteredNavigation();
  const activeNav = useActiveNavItem();

  return (
    <aside
      className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''}`}
      aria-label="Main navigation"
    >
      <nav className={styles.sidebarInner}>
        <div className={styles.navList}>
          {navItems.map((item) => (
            <SidebarNavItem
              key={item.id}
              item={item}
              collapsed={collapsed}
              isActive={activeNav.parentId === item.id}
              activeChildId={activeNav.childId}
              t={t}
            />
          ))}
        </div>
        <div className={styles.sidebarFooter}>
          <SidebarFooterItem collapsed={collapsed} t={t} />
          {!collapsed && (
            <div className={styles.versionInfo}>
              <p className={styles.versionText}>BhriguOne Platform v{version}</p>
              <p className={styles.versionText}>Bhrigu Future Engineered</p>
            </div>
          )}
        </div>
      </nav>
    </aside>
  );
}

// =============================================================================
// Nav Item
// =============================================================================

interface SidebarNavItemProps {
  item: NavItem;
  collapsed: boolean;
  isActive: boolean;
  activeChildId: string | null;
  t: ReturnType<typeof useTranslations>;
}

function SidebarNavItem({ item, collapsed, isActive, activeChildId, t }: SidebarNavItemProps) {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const [isExpanded, setIsExpanded] = useState(isActive);
  const hasChildren = item.children && item.children.length > 0;
  const Icon = item.icon;

  const handleClick = useCallback(() => {
    if (hasChildren) {
      setIsExpanded((prev) => !prev);
    } else {
      router.push(`/${locale}${item.href}`);
    }
  }, [hasChildren, router, locale, item.href]);

  const button = (
    <button
      type="button"
      className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
      onClick={handleClick}
      aria-expanded={hasChildren ? isExpanded : undefined}
    >
      <span className={styles.navIcon}>
        <Icon size={16} />
      </span>
      {!collapsed && (
        <>
          <span className={styles.navLabel}>{t(item.labelKey)}</span>
          {hasChildren && (
            <ChevronDown
              size={16}
              className={`${styles.navChevron} ${isExpanded ? styles.navChevronOpen : ''}`}
            />
          )}
        </>
      )}
    </button>
  );

  return (
    <div className={styles.navItemWrapper}>
      {collapsed ? (
        <Tooltip label={t(item.labelKey)} align="right">
          {button}
        </Tooltip>
      ) : (
        button
      )}
      {/* Sub-items */}
      {!collapsed && hasChildren && isExpanded && (
        <div className={styles.navSubList}>
          {(item.children ?? []).map((child) => (
            <SubItem
              key={child.id}
              item={child}
              isActive={activeChildId === child.id}
              locale={locale}
              t={t}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Sub-item
// =============================================================================

interface SubItemProps {
  item: NavItem;
  isActive: boolean;
  locale: string;
  t: ReturnType<typeof useTranslations>;
}

function SubItem({ item, isActive, locale, t }: SubItemProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      className={`${styles.navSubItem} ${isActive ? styles.navSubItemActive : ''}`}
      onClick={() => router.push(`/${locale}${item.href}`)}
    >
      {isActive && <Checkmark size={16} className={styles.navSubItemCheck} />}
      <span className={styles.navSubItemLabel}>{t(item.labelKey)}</span>
    </button>
  );
}

// =============================================================================
// Footer item (Help)
// =============================================================================

interface SidebarFooterItemProps {
  collapsed: boolean;
  t: ReturnType<typeof useTranslations>;
}

function SidebarFooterItem({ collapsed, t }: SidebarFooterItemProps) {
  const button = (
    <button type="button" className={styles.navItem}>
      <Help size={16} className={styles.navIcon} />
      {!collapsed && <span className={styles.navLabel}>{t('help')}</span>}
    </button>
  );

  if (collapsed) {
    return (
      <Tooltip label={t('help')} align="right">
        {button}
      </Tooltip>
    );
  }

  return button;
}
