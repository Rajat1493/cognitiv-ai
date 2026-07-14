'use client';

import { useState, useCallback, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronUp, ChevronDown, Search, WarningFilled, Close } from '@carbon/react/icons';

import type { OntologyObjectTypeSchemaResponse } from '@/types';
import { usePaletteData, OBJECT_TYPE_COLORS, getItemNameKey } from '@/lib/blueprint/usePaletteData';
import { useAppSelector } from '@/lib/store/hooks';
import PaletteTile from './PaletteTile';
import styles from './PaletteContent.module.scss';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface PaletteItemData {
  id: string;
  name: string;
  color: string;
  type: string;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface PaletteContentProps {
  /** Display label of the selected domain (e.g. "MES"); empty string means "all". */
  selectedDomain: string;
  /** Stable key ID of the selected domain (used for API calls). */
  selectedDomainKeyId?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Humanise an objectKind code into a category display name. */
function formatKindLabel(kind: string): string {
  // e.g. "ARTIFACT" → "Artifact", "VALUE_OBJECT" → "Value Object"
  return kind
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/** Convert an ObjectType schema entry into a palette item (without the translated name). */
function schemaToPaletteItem(
  schema: OntologyObjectTypeSchemaResponse,
): Omit<PaletteItemData, 'name'> & { code: string; objectKind: string } {
  const code = schema.objectType.code ?? '';
  return {
    id: code.toLowerCase(),
    color: OBJECT_TYPE_COLORS[code] ?? '#6f6f6f',
    type: code.toLowerCase(),
    code,
    objectKind: schema.objectType.objectKind ?? 'OTHER',
  };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function PaletteContent({
  selectedDomain,
  selectedDomainKeyId,
}: PaletteContentProps) {
  const t = useTranslations('blueprintStudio');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [showNotification, setShowNotification] = useState(true);

  const { objectTypeSchemas, isLoading, error } = usePaletteData(selectedDomainKeyId);

  const blueprintExists = useAppSelector((state) =>
    state.blueprintStudio.nodes.some((n) => n.type === 'blueprint'),
  );
  const readonly = useAppSelector((s) => s.blueprintStudio.readonly);

  const toggleCategory = useCallback((categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  }, []);

  // Build palette items from the domain schema, grouped by objectKind (categories)
  const categories = useMemo(() => {
    const grouped = new Map<
      string,
      (Omit<PaletteItemData, 'name'> & { code: string; objectKind: string })[]
    >();

    for (const schema of objectTypeSchemas) {
      if (schema.objectType.isActive === false || !schema.objectType.code) continue;

      const item = schemaToPaletteItem(schema);
      const kind = item.objectKind;
      const list = grouped.get(kind);
      if (list) {
        list.push(item);
      } else {
        grouped.set(kind, [item]);
      }
    }

    // Sort categories alphabetically, build final shape
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([kind, items]) => ({
        id: kind,
        label: formatKindLabel(kind),
        items: items.map((item) => ({
          ...item,
          name: t(getItemNameKey(item.code) as Parameters<typeof t>[0]),
        })),
      }));
  }, [objectTypeSchemas, t]);

  // Apply search filter
  const filteredCategories = useMemo(
    () =>
      categories.map((category) => ({
        ...category,
        items: searchQuery
          ? category.items.filter((item) =>
              item.name.toLowerCase().includes(searchQuery.toLowerCase()),
            )
          : category.items,
      })),
    [categories, searchQuery],
  );

  const domainLabel = selectedDomain || t('paletteNoFilter');

  return (
    <div className={styles.paletteContent}>
      {/* Search */}
      <div className={styles.searchBar}>
        <Search size={16} className={styles.searchIcon} />
        <input
          type="text"
          placeholder={t('paletteSearchPlaceholder')}
          className={styles.searchInput}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label={t('paletteSearchPlaceholder')}
        />
      </div>

      {/* Domain / Module filter badge */}
      <div className={styles.domainFilter}>
        <span className={styles.domainLabel}>{t('paletteDomainLabel')}</span>
        <span className={styles.domainTag}>{domainLabel}</span>
      </div>

      {/* Domain filter notification — shown when a domain is selected */}
      {selectedDomain && showNotification && (
        <div className={styles.notification}>
          <WarningFilled size={20} className={styles.notificationIcon} />
          <div className={styles.notificationText}>
            <span className={styles.notificationTitle}>{t('paletteFilteredTitle')}</span>
            <span className={styles.notificationMessage}>
              {t('paletteFilteredFor', { domain: selectedDomain })}
            </span>
          </div>
          <button
            type="button"
            className={styles.notificationClose}
            onClick={() => setShowNotification(false)}
            aria-label={t('paletteDismissNotification')}
          >
            <Close size={16} />
          </button>
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className={styles.categoryList}>
          <p>{t('paletteLoading')}</p>
        </div>
      )}

      {/* Error state */}
      {error && !isLoading && (
        <div className={styles.categoryList}>
          <p>{t('paletteError')}</p>
        </div>
      )}

      {/* Prompt to select a domain when none is chosen */}
      {!isLoading && !error && !selectedDomainKeyId && (
        <div className={styles.categoryList}>
          <p>{t('paletteSelectDomain')}</p>
        </div>
      )}

      {/* Categories — grouped by objectKind from the domain schema */}
      {!isLoading && !error && selectedDomainKeyId && (
        <div className={styles.categoryList}>
          {filteredCategories.map((category) => {
            const isExpanded = expandedCategories.has(category.id);
            const totalCount = categories.find((c) => c.id === category.id)?.items.length ?? 0;
            const itemCount = searchQuery ? category.items.length : totalCount;

            return (
              <div key={category.id} className={styles.categoryGroup}>
                <button
                  type="button"
                  className={`${styles.categoryRow} ${isExpanded ? styles.categoryRowExpanded : ''}`}
                  onClick={() => toggleCategory(category.id)}
                  aria-expanded={isExpanded}
                >
                  <div className={styles.categoryInfo}>
                    <span className={styles.categoryName}>{category.label}</span>
                    <span className={styles.categoryCount}>{itemCount}</span>
                  </div>
                  {isExpanded ? (
                    <ChevronDown size={16} className={styles.categoryChevron} />
                  ) : (
                    <ChevronUp size={16} className={styles.categoryChevron} />
                  )}
                </button>

                {isExpanded && category.items.length > 0 && (
                  <div className={styles.itemList}>
                    {category.items.map((item) => (
                      <PaletteTile
                        key={item.id}
                        item={item}
                        disabled={(item.type === 'blueprint' && blueprintExists) || readonly}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
