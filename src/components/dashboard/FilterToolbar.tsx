'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, Select, SelectItem, Tile } from '@carbon/react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import styles from '@/styles/components/dashboard/FilterToolbar.module.scss';

export type FilterKey = 'drafts' | 'pendingReview' | 'pendingApproval' | 'rejected';

const SORT_KEYS = [
  { value: 'date-desc', tKey: 'filter.sortDateDesc' },
  { value: 'date-asc', tKey: 'filter.sortDateAsc' },
  { value: 'name-asc', tKey: 'filter.sortNameAsc' },
  { value: 'name-desc', tKey: 'filter.sortNameDesc' },
] as const;

const FILTER_KEYS: FilterKey[] = ['drafts', 'pendingReview', 'pendingApproval', 'rejected'];

/** Debounce delay (ms) before the search query updates the URL. */
const SEARCH_DEBOUNCE_MS = 400;

interface FilterButtonProps {
  label: string;
  active: boolean;
  onActivate: () => void;
}

function FilterButton({ label, active, onActivate }: FilterButtonProps) {
  return (
    <div className={`${styles.tabWrapper} ${active ? styles.tabWrapperActive : ''}`}>
      <button
        type="button"
        onClick={onActivate}
        className={`${styles.tab} ${active ? styles.tabActive : ''}`}
      >
        <span>{label}</span>
      </button>
    </div>
  );
}

export default function FilterToolbar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const t = useTranslations('dashboard');

  const activeType = (searchParams.get('type') as FilterKey) ?? 'drafts';
  const sort = searchParams.get('sort') ?? 'date-desc';

  const urlSearch = searchParams.get('search') ?? '';
  const [search, setSearch] = useState(urlSearch);
  useEffect(() => {
    setSearch(urlSearch);
  }, [urlSearch]);

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const pushUrl = useCallback(
    (type: FilterKey, q: string, s: string) => {
      const params = new URLSearchParams();
      params.set('type', type);
      if (q) params.set('search', q);
      if (s !== 'date-desc') params.set('sort', s);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname],
  );

  const selectType = (type: FilterKey) => {
    if (type === activeType) return;
    pushUrl(type, '', 'date-desc');
  };

  const handleSearchChange = useCallback(
    (val: string) => {
      setSearch(val);
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = setTimeout(() => {
        pushUrl(activeType, val, sort);
      }, SEARCH_DEBOUNCE_MS);
    },
    [activeType, sort, pushUrl],
  );

  return (
    <Tile className={styles.tile}>
      <div className={styles.row}>
        <div className={styles.filterButtons}>
          {FILTER_KEYS.map((key) => (
            <FilterButton
              key={key}
              label={t(key)}
              active={activeType === key}
              onActivate={() => selectType(key)}
            />
          ))}
        </div>
        <div className={styles.searchWrapper}>
          <Search
            size="lg"
            placeholder={t('filter.searchPlaceholder')}
            labelText={t('filter.searchLabel')}
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className={styles.selectWrapper}>
          <Select
            id="sort-select"
            labelText={t('filter.sortLabel')}
            hideLabel
            size="lg"
            value={sort}
            onChange={(e) => {
              pushUrl(activeType, search, e.target.value);
            }}
          >
            {SORT_KEYS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} text={t(opt.tKey)} />
            ))}
          </Select>
        </div>
      </div>
    </Tile>
  );
}
