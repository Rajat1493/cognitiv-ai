'use client';

import { Menu as MenuIcon, NotificationNew } from '@carbon/react/icons';
import BrandLogo from './BrandLogo';
import EnvironmentTag from './EnvironmentTag';
import SiteSelector from './SiteSelector';
import UserProfile from './UserProfile';
import styles from './Header.module.scss';

interface HeaderProps {
  environment: string;
  onToggleSidebar: () => void;
}

export default function Header({ environment, onToggleSidebar }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        {/* Left section */}
        <div className={styles.headerLeft}>
          <button
            type="button"
            className={styles.menuTrigger}
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
          >
            <MenuIcon size={20} />
          </button>
          <BrandLogo />
          <EnvironmentTag environment={environment} />
        </div>

        {/* Spacer */}
        <div className={styles.headerSpacer} />

        {/* Right section */}
        <div className={styles.headerRight}>
          <SiteSelector />
          <span className={styles.headerDivider} />
          <button type="button" className={styles.iconButton} aria-label="Notifications">
            <NotificationNew size={24} />
          </button>
          <span className={styles.headerDivider} />
          <UserProfile />
        </div>
      </div>
    </header>
  );
}
