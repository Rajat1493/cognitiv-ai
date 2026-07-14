'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import Breadcrumbs from './Breadcrumbs';
import styles from './LayoutShell.module.scss';

const SIDEBAR_STORAGE_KEY = 'bhrigu:sidebar-collapsed';

interface LayoutShellProps {
  children: React.ReactNode;
  environment: string;
  version: string;
}

export default function LayoutShell({ children, environment, version }: LayoutShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Restore sidebar state from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (stored !== null) {
      setSidebarCollapsed(stored === 'true');
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  return (
    <div className={styles.shell}>
      <div className={styles.headerArea}>
        <Header environment={environment} onToggleSidebar={toggleSidebar} />
      </div>
      <div className={styles.bodyArea}>
        <Sidebar collapsed={sidebarCollapsed} version={version} />
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
