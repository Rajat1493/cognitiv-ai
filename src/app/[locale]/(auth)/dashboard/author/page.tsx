'use client';

import { useState, useEffect } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import { Role } from '@/lib/auth';
import { useTranslations } from 'next-intl';
import { Tile } from '@carbon/react';
import { RecentlyViewed } from '@carbon/react/icons';
import StatCard from '@/components/dashboard/StatCard';
import FilterToolbar from '@/components/dashboard/FilterToolbar';
import EntryList from '@/components/dashboard/EntryList';
import apiClient from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import { blueprintToEntry } from '@/types/entry';
import type { BlueprintSummaryResponse, Entry } from '@/types/entry';
import styles from '@/styles/pages/dashboard/dashboard.module.scss';

const DraftIcon = (
  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M26 2C26.5302 2.00061 27.0381 2.21197 27.4131 2.58691C27.788 2.96185 27.9994 3.46975 28 4V28C27.9994 28.5302 27.788 29.0381 27.4131 29.4131C27.0381 29.788 26.5302 29.9994 26 30H6C5.46975 29.9994 4.96185 29.788 4.58691 29.4131C4.21197 29.0381 4.00061 28.5302 4 28V4C4.00061 3.46975 4.21197 2.96185 4.58691 2.58691C4.96185 2.21197 5.46975 2.00061 6 2H26ZM6 28H26V4H6V28ZM16 12V14H9V12H16ZM20 9H9V7H20V9Z"
      fill="currentColor"
    />
  </svg>
);

const RejectedIcon = (
  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M19.0002 30H13.0002V28H19.0002V30ZM21.0002 26H11.0002V24H21.0002V26ZM16.0002 4C13.8793 4.00247 11.8457 4.84597 10.3459 6.3457C8.8462 7.84546 8.00266 9.87904 8.00023 12C7.93008 13.1758 8.15006 14.3511 8.64085 15.4219C9.13163 16.4926 9.87823 17.4262 10.8147 18.1406C11.8894 19.1338 13.0002 20.16 13.0002 22H11.0002C11.0002 21.0815 10.4719 20.5508 9.46019 19.6162C8.32152 18.7117 7.41428 17.5495 6.81273 16.2256C6.21116 14.9014 5.93234 13.4528 6.00023 12C6.00316 9.34877 7.05815 6.80734 8.93284 4.93262C10.8075 3.05792 13.349 2.00297 16.0002 2V4ZM25.2756 16C24.6515 17.399 23.714 18.6357 22.5354 19.6143C21.5266 20.5499 21.0002 21.0806 21.0002 22H19.0002C19.0002 20.1611 20.1072 19.1348 21.178 18.1426C21.9027 17.5258 22.5305 16.8036 23.0403 16H25.2756ZM22.8293 2.11523C23.9932 1.88374 25.1998 2.00296 26.2961 2.45703C27.3925 2.91116 28.3302 3.6803 28.9895 4.66699C29.6486 5.65359 30.0002 6.81349 30.0002 8C29.9985 9.59056 29.366 11.1154 28.2414 12.2402C27.1166 13.3651 25.591 13.9983 24.0002 14C22.8137 14 21.6538 13.6483 20.6672 12.9893C19.6805 12.33 18.9114 11.3923 18.4573 10.2959C18.0032 9.19957 17.884 7.99295 18.1155 6.8291C18.347 5.66536 18.919 4.59684 19.758 3.75781C20.597 2.91881 21.6656 2.3468 22.8293 2.11523ZM20.5676 5.98145C20.2003 6.59108 20.0039 7.2883 20.0002 8C20.0014 9.06047 20.4232 10.0773 21.1731 10.8271C21.9229 11.577 22.9398 11.9988 24.0002 12C24.712 11.9963 25.4101 11.7999 26.0198 11.4326L20.5676 5.98145ZM24.0002 4C23.2885 4.00377 22.5913 4.20012 21.9817 4.56738L27.4338 10.0186C27.801 9.409 27.9965 8.71158 28.0002 8C27.999 6.9395 27.5773 5.92274 26.8274 5.17285C26.0775 4.423 25.0607 4.00119 24.0002 4Z"
      fill="#D64545"
    />
  </svg>
);

const STATUS_CARD_META = [
  {
    icon: DraftIcon,
    statusKey: 'drafts' as const,
    titleKey: 'drafts',
    variant: 'primary' as const,
  },
  {
    icon: RecentlyViewed,
    statusKey: 'pendingReview' as const,
    titleKey: 'pendingReview',
    variant: 'purple' as const,
  },
  {
    icon: RecentlyViewed,
    statusKey: 'pendingApproval' as const,
    titleKey: 'pendingApproval',
    variant: 'purple' as const,
  },
  {
    icon: RejectedIcon,
    statusKey: 'rejected' as const,
    titleKey: 'rejected',
    variant: 'error' as const,
  },
];

export default function AuthorDashboardPage() {
  const t = useTranslations('dashboard');
  const [allEntries, setAllEntries] = useState<Entry[]>([]);

  useEffect(() => {
    apiClient
      .get<BlueprintSummaryResponse[]>('/v1/blueprints/summary', {
        baseURL: PROXY_ROUTES.blueprint,
      })
      .then(({ data }) => setAllEntries(data.map(blueprintToEntry)))
      .catch(() => {});
  }, []);
  const counts = {
    drafts: allEntries.filter((e) => e.status === 'drafts').length,
    pendingReview: allEntries.filter((e) => e.status === 'pendingReview').length,
    pendingApproval: allEntries.filter((e) => e.status === 'pendingApproval').length,
    rejected: allEntries.filter((e) => e.status === 'rejected').length,
  };

  return (
    <RoleGuard allowedRoles={[Role.ADMIN, Role.AUTHOR]}>
      <div className={styles.page}>
        <h1 className={styles.pageTitle}>{t('title')}</h1>
        <div className={styles.statsRow}>
          {STATUS_CARD_META.map(({ icon, statusKey, titleKey, variant }) => (
            <StatCard
              key={titleKey}
              icon={icon}
              count={counts[statusKey]}
              title={t(titleKey)}
              variant={variant}
            />
          ))}
        </div>
        <Tile>
          <h3 className={styles.pageTitle}>{t('subtitle')}</h3>
          <FilterToolbar />
          <EntryList allEntries={allEntries} />
        </Tile>
      </div>
    </RoleGuard>
  );
}
