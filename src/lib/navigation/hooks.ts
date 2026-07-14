'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import { useAuth } from '@/lib/auth';
import { Role } from '@/lib/auth/types';
import { navigationConfig } from './config';
import type { NavItem } from './types';

/** Strip the locale prefix from pathname: /en/dashboard → /dashboard */
function stripLocale(pathname: string): string {
  return pathname.replace(/^\/[a-z]{2}(?=\/|$)/, '') || '/';
}

/** Check if a user with given roles can see a nav item.
 *  SUPER_ADMIN can see everything. */
function isVisible(item: NavItem, userRoles: Role[]): boolean {
  if (!item.roles || item.roles.length === 0) return true;
  if (userRoles.includes(Role.SUPER_ADMIN)) return true;
  return item.roles.some((role) => userRoles.includes(role));
}

/** Get navigation items filtered by user roles */
export function useFilteredNavigation(): NavItem[] {
  const { currentRoles } = useAuth();

  return useMemo(() => {
    return navigationConfig
      .filter((item) => isVisible(item, currentRoles))
      .map((item) => ({
        ...item,
        children: item.children?.filter((child) => isVisible(child, currentRoles)),
      }));
  }, [currentRoles]);
}

/** Determine which nav item (and optionally sub-item) is currently active */
export function useActiveNavItem(): { parentId: string | null; childId: string | null } {
  const pathname = usePathname();

  return useMemo(() => {
    const path = stripLocale(pathname);

    // Check sub-items first (more specific match)
    for (const item of navigationConfig) {
      if (item.children) {
        for (const child of item.children) {
          if (path === child.href || path.startsWith(child.href + '/')) {
            return { parentId: item.id, childId: child.id };
          }
        }
      }
    }

    // Check top-level items
    for (const item of navigationConfig) {
      if (path === item.href || path.startsWith(item.href + '/')) {
        return { parentId: item.id, childId: null };
      }
    }

    return { parentId: null, childId: null };
  }, [pathname]);
}

/** Generate breadcrumb segments from current pathname */
export function useBreadcrumbs(): Array<{ labelKey: string; href: string }> {
  const pathname = usePathname();

  return useMemo(() => {
    const path = stripLocale(pathname);
    const segments = path.split('/').filter(Boolean);
    const crumbs: Array<{ labelKey: string; href: string }> = [];

    let currentPath = '';
    for (const segment of segments) {
      currentPath += `/${segment}`;

      // Try to find a matching nav item for this path
      let labelKey = segment;
      for (const item of navigationConfig) {
        if (item.href === currentPath) {
          labelKey = item.labelKey;
          break;
        }
        if (item.children) {
          for (const child of item.children) {
            if (child.href === currentPath) {
              labelKey = child.labelKey;
              break;
            }
          }
        }
      }

      crumbs.push({ labelKey, href: currentPath });
    }

    return crumbs;
  }, [pathname]);
}
