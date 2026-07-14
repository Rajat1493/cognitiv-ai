'use client';

import { useState } from 'react';
import {
  Header,
  HeaderName,
  HeaderNavigation,
  HeaderMenuItem,
  HeaderGlobalBar,
  HeaderGlobalAction,
  SideNav,
  SideNavItems,
  SideNavLink,
} from '@carbon/react';
import { Switcher, UserAvatar } from '@carbon/react/icons';
import { useTranslations } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';

import Sidebar from './Sidebar';
import styles from './AppShell.module.scss';

export default function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const t = useTranslations('common');
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const [isSideNavExpanded, setIsSideNavExpanded] = useState(false);

  return (
    <>
      <Header aria-label={t('appName')}>
        <HeaderName href={`/${locale}`} prefix="">
          {t('appName')}
        </HeaderName>
        <HeaderNavigation aria-label={t('appName')}>
          <HeaderMenuItem href={`/${locale}`}>{t('home')}</HeaderMenuItem>
          <HeaderMenuItem href={`/${locale}/dashboard/author`}>{t('dashboard')}</HeaderMenuItem>
          <HeaderMenuItem href={`/${locale}/smart-authoring`}>{t('smartAuthoring')}</HeaderMenuItem>
        </HeaderNavigation>
        <HeaderGlobalBar>
          <HeaderGlobalAction
            aria-label="Language"
            onClick={() => {
              const newLocale = locale === 'en' ? 'de' : 'en';
              const path = globalThis.location.pathname.replace(`/${locale}`, `/${newLocale}`);
              router.push(path);
            }}
          >
            <Switcher size={20} />
          </HeaderGlobalAction>
          <HeaderGlobalAction aria-label="User">
            <UserAvatar size={20} />
          </HeaderGlobalAction>
        </HeaderGlobalBar>
        <SideNav
          aria-label="Side navigation"
          expanded={isSideNavExpanded}
          onSideNavBlur={() => setIsSideNavExpanded(false)}
          href="#main-content"
          onOverlayClick={() => setIsSideNavExpanded(false)}
        >
          <SideNavItems>
            <SideNavLink href={`/${locale}`}>{t('home')}</SideNavLink>
            <SideNavLink href={`/${locale}/dashboard/author`}>{t('dashboard')}</SideNavLink>
          </SideNavItems>
        </SideNav>
      </Header>
      <div className={styles.mainLayout}>
        <Sidebar />
        <main id="main-content" className={styles.mainContent}>
          {children}
        </main>
      </div>
    </>
  );
}
