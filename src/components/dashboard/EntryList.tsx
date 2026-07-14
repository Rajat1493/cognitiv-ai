'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Tile, SkeletonText } from '@carbon/react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { filterAndPaginateEntries } from '@/lib/api/entries';
import EntryCard from '@/components/dashboard/EntryCard';
import PendingReviewCard from '@/components/dashboard/PendingReviewCard';
import type { Entry, EntryFilters, EntryStatus, PendingReviewEntry } from '@/types/entry';
import styles from '@/styles/components/dashboard/EntryList.module.scss';

const PAGE_SIZE = 20;

interface EntryListProps {
  allEntries?: Entry[];
}

export default function EntryList({ allEntries }: EntryListProps = {}) {
  const t = useTranslations('dashboard');
  const searchParams = useSearchParams();

  const status = (searchParams.get('type') ?? 'drafts') as EntryStatus;
  const search = searchParams.get('search') ?? '';
  const sort = searchParams.get('sort') ?? 'date-desc';

  const [entries, setEntries] = useState<Entry[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const entriesCount = allEntries?.length ?? -1;
  const filtersKey = `${status}|${search}|${sort}|${entriesCount}`;
  const filtersKeyRef = useRef(filtersKey);

  // Reset when filters change
  useEffect(() => {
    filtersKeyRef.current = filtersKey;
    setEntries([]);
    setPage(1);
    setHasMore(true);
    setInitialLoading(true);
    setLoadingMore(false);
  }, [filtersKey]);

  const loadPage = useCallback(
    async (pageToLoad: number) => {
      if (pageToLoad === 1) setInitialLoading(true);
      else setLoadingMore(true);

      const filters: EntryFilters = {
        status,
        search,
        sort,
        page: pageToLoad,
        pageSize: PAGE_SIZE,
      };
      const res = filterAndPaginateEntries(allEntries ?? [], filters);

      // Discard stale responses if filters changed mid-flight
      if (filtersKeyRef.current !== filtersKey) {
        if (pageToLoad === 1) setInitialLoading(false);
        else setLoadingMore(false);
        return;
      }

      setEntries((prev) => (pageToLoad === 1 ? res.items : [...prev, ...res.items]));
      setHasMore(pageToLoad < res.totalPages);
      setInitialLoading(false);
      setLoadingMore(false);
    },
    [status, search, sort, filtersKey, allEntries],
  );

  useEffect(() => {
    loadPage(page);
  }, [page, loadPage]);

  // IntersectionObserver sentinel
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !initialLoading) {
          setPage((p) => p + 1);
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, initialLoading]);

  if (initialLoading) {
    return (
      <div className={styles.listWrapper}>
        <div className={styles.entryGrid}>
          {Array.from({ length: 8 }, (_, i) => `skeleton-${i + 1}`).map((id) => (
            <Tile key={id} className={styles.skeletonCard}>
              <SkeletonText paragraph lineCount={3} />
            </Tile>
          ))}
        </div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className={styles.listWrapper}>
        <p className={styles.emptyState}>{t('card.noResults')}</p>
      </div>
    );
  }

  return (
    <div className={styles.listWrapper}>
      <div className={styles.entryGrid}>
        {entries.map((entry) =>
          status === 'pendingReview' ? (
            <PendingReviewCard key={entry.entryId} entry={entry as PendingReviewEntry} />
          ) : (
            <EntryCard key={entry.entryId} entry={entry} />
          ),
        )}

        {loadingMore &&
          Array.from({ length: 4 }, (_, i) => `more-skeleton-${i + 1}`).map((id) => (
            <Tile key={id} className={styles.skeletonCard}>
              <SkeletonText paragraph lineCount={3} />
            </Tile>
          ))}
      </div>

      <div ref={sentinelRef} className={styles.sentinel} />
    </div>
  );
}
