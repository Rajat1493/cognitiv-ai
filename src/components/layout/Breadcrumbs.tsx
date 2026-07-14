'use client';

import { useTranslations } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';
import { useBreadcrumbs } from '@/lib/navigation';
import styles from './Breadcrumbs.module.scss';

export default function Breadcrumbs() {
  const crumbs = useBreadcrumbs();
  const t = useTranslations('nav');
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  if (crumbs.length <= 1) return null;

  return (
    <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
      <ol className={styles.breadcrumbList}>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          let label: string;
          try {
            label = t(crumb.labelKey);
          } catch {
            // Fallback: capitalize the segment
            label = crumb.labelKey.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          }

          return (
            <li key={crumb.href} className={styles.breadcrumbItem}>
              {!isLast ? (
                <>
                  <button
                    type="button"
                    className={styles.breadcrumbLink}
                    onClick={() => router.push(`/${locale}${crumb.href}`)}
                  >
                    {label}
                  </button>
                  <span className={styles.breadcrumbSeparator} aria-hidden="true">
                    /
                  </span>
                </>
              ) : (
                <span className={styles.breadcrumbCurrent} aria-current="page">
                  {label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
