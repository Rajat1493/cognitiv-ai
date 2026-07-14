'use client';

import { Search } from '@carbon/react';
import EquipmentDropdown from './EquipmentDropdown';
import styles from './Equipmentmaster.module.scss';
import type { EquipmentClassSortBy, SortDirection, ActiveStatus, TemplateStatus } from '@/types/equipment';

const STATUS_OPTIONS = [
  { id: 'active', text: 'Active' },
  { id: 'inactive', text: 'Inactive' },
  { id: 'both', text: 'Both' },
] as const;

const TEMPLATE_STATUS_OPTIONS = [
  { id: 'all', text: 'All' },
  { id: 'notConfigured', text: 'Not Configured' },
  { id: 'draftOnly', text: 'Draft Only' },
  { id: 'published', text: 'Published' },
  { id: 'archived', text: 'Archived' },
] as const;

const DOMAIN_FLAG_OPTIONS = ['MES', 'GMP', 'CMMS', 'LES', 'LIMS'].map((f) => ({
  id: f,
  text: f,
}));

const SORT_FIELDS = [
  { id: 'name', text: 'Name' },
  { id: 'classCode', text: 'Class Code' },
  { id: 'instanceCount', text: 'Instance Count' },
  { id: 'lastModifiedAt', text: 'Last Modified' },
];

function getSortItems(sortBy: EquipmentClassSortBy, sortDirection: SortDirection) {
  return SORT_FIELDS.map((field) => ({
    id: field.id,
    text: field.id === sortBy ? `${field.text} ${sortDirection === 'asc' ? '↑' : '↓'}` : field.text,
  }));
}

interface EquipmentClassToolbarProps {
  readonly search: string;
  readonly onSearchChange: (value: string) => void;
  readonly activeFilter: ActiveStatus;
  readonly onActiveFilterChange: (value: ActiveStatus) => void;
  readonly selectedDomainFlags: string[];
  readonly onDomainFlagsChange: (flags: string[]) => void;
  readonly templateStatusFilter: TemplateStatus | undefined;
  readonly onTemplateStatusChange: (value: TemplateStatus | undefined) => void;
  readonly sortBy: EquipmentClassSortBy;
  readonly sortDirection: SortDirection;
  readonly onSortChange: (sortBy: EquipmentClassSortBy, sortDirection: SortDirection) => void;
}

export default function EquipmentClassToolbar({
  search,
  onSearchChange,
  activeFilter,
  onActiveFilterChange,
  selectedDomainFlags,
  onDomainFlagsChange,
  templateStatusFilter,
  onTemplateStatusChange,
  sortBy,
  sortDirection,
  onSortChange,
}: EquipmentClassToolbarProps) {
  return (
    <section className={`${styles.card} ${styles.toolbarCard}`}>
      <div className={styles.toolbarRow}>
        <div className={styles.searchWrap}>
          <Search
            id="class-search"
            size="md"
            placeholder="Search classes..."
            labelText="Search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            closeButtonLabelText="Clear"
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', paddingLeft: 'var(--spacing-4)' }}>Filter by Status</span>
          <EquipmentDropdown
            id="active-filter"
            label="Status"
            items={STATUS_OPTIONS}
            selectedItem={STATUS_OPTIONS.find((o) => o.id === activeFilter) ?? STATUS_OPTIONS[0]}
            onChange={(item) => onActiveFilterChange(item.id as ActiveStatus)}
          />
          </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', paddingLeft: 'var(--spacing-4)' }}>Filter by Domain Flags</span>
          <EquipmentDropdown
            id="domain-flag-filter"
            label="Domain Flags"
            multiSelect
            items={DOMAIN_FLAG_OPTIONS}
            selectedItems={DOMAIN_FLAG_OPTIONS.filter((o) => selectedDomainFlags.includes(o.id))}
            onMultiChange={(items) => onDomainFlagsChange(items.map((i) => i.id))}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', paddingLeft: 'var(--spacing-4)' }}>Filter by Template Status</span>
          <EquipmentDropdown
            id="template-status-filter"
            label="Template Status"
            items={TEMPLATE_STATUS_OPTIONS}
            selectedItem={TEMPLATE_STATUS_OPTIONS.find((o) => o.id === (templateStatusFilter ?? 'all')) ?? TEMPLATE_STATUS_OPTIONS[0]}
            onChange={(item) => onTemplateStatusChange(item.id === 'all' ? undefined : item.id as TemplateStatus)}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', paddingLeft: 'var(--spacing-4)' }}>Sort by</span>
          <EquipmentDropdown
            id="sort-field"
            label="Sort by"
            items={getSortItems(sortBy, sortDirection)}
            selectedItem={getSortItems(sortBy, sortDirection).find((o) => o.id === sortBy) ?? getSortItems(sortBy, sortDirection)[0]}
            onChange={(item) => {
              if (item.id === sortBy) {
                onSortChange(sortBy, sortDirection === 'asc' ? 'desc' : 'asc');
              } else {
                onSortChange(item.id as EquipmentClassSortBy, 'asc');
              }
            }}
          />
        </div>
      </div>
    </section>
  );
}
