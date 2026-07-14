'use client';

import { useMemo, useState } from 'react';
import {
  DataTable,
  DataTableSkeleton,
  InlineNotification,
  Select,
  SelectItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
  TextInput,
} from '@carbon/react';
import { useTranslations } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';
import useSWR from 'swr';

import RoleGuard from '@/components/auth/RoleGuard';
import { useAuth } from '@/lib/auth';
import { Role } from '@/lib/auth/types';
import { getBlueprintSummaries } from '@/lib/api/blueprints';
import { BlueprintStatus, BlueprintType, type BlueprintSummaryResponse } from '@/types/blueprint';
import { formatDate } from '@/lib/utils/formatDate';
import { BLUEPRINT_STATUS_TAG_TYPE } from '@/lib/blueprint/styleRules';

// ---------------------------------------------------------------------------
// Table column keys
// ---------------------------------------------------------------------------

const HEADERS = [
  { key: 'name', header: 'name' },
  { key: 'type', header: 'type' },
  { key: 'status', header: 'status' },
  { key: 'version', header: 'version' },
  { key: 'updatedAt', header: 'updatedAt' },
];

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function BlueprintPage() {
  const t = useTranslations('blueprint');
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  const { currentTenant } = useAuth();
  const tenantId = currentTenant?.id ?? '';

  const [typeFilter, setTypeFilter] = useState('');
  const [nameFilter, setNameFilter] = useState('');

  const { data, error, isLoading } = useSWR<BlueprintSummaryResponse[]>(
    tenantId ? ['/v1/blueprints/summary', tenantId] : null,
    () => getBlueprintSummaries(tenantId),
  );

  // TODO: Replace client-side filter with BE query params once available.
  const filtered = useMemo(() => {
    if (!data) return [];
    return data.filter((b) => {
      const matchesType = typeFilter === '' || b.type === typeFilter;
      const matchesName =
        nameFilter === '' || b.name.toLowerCase().includes(nameFilter.toLowerCase());
      return matchesType && matchesName;
    });
  }, [data, typeFilter, nameFilter]);

  const rows = filtered.map((b) => ({
    id: b.blueprintId,
    name: b.name,
    type: b.type,
    status: b.status,
    version: b.version,
    updatedAt: formatDate(b.updatedAt),
  }));

  return (
    <RoleGuard allowedRoles={[Role.ADMIN, Role.AUTHOR]}>
      <div style={{ padding: 'var(--spacing-16)' }}>
        <h1
          style={{
            fontFamily: 'var(--font-family-primary)',
            fontSize: 'var(--font-size-h1)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-text-primary)',
            margin: '0 0 var(--spacing-16)',
          }}
        >
          {t('title')}
        </h1>

        {/* Filter bar */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--spacing-16)',
            marginBottom: 'var(--spacing-16)',
            flexWrap: 'wrap',
          }}
        >
          <Select
            id="blueprint-type-filter"
            labelText={t('filterType')}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{ minWidth: 180 }}
          >
            <SelectItem value="" text={t('filterTypeAll')} />
            {Object.values(BlueprintType).map((bt) => (
              <SelectItem key={bt} value={bt} text={bt} />
            ))}
          </Select>

          <TextInput
            id="blueprint-name-filter"
            labelText={t('filterName')}
            placeholder={t('filterNamePlaceholder')}
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            style={{ minWidth: 200 }}
          />
        </div>

        {/* Error */}
        {error && (
          <InlineNotification
            kind="error"
            title={t('errorTitle')}
            subtitle={(error as { detail?: string }).detail ?? t('errorSubtitle')}
            lowContrast
            style={{ marginBottom: 'var(--spacing-16)' }}
          />
        )}

        {/* Loading skeleton */}
        {isLoading && (
          <DataTableSkeleton headers={HEADERS.map((h) => ({ header: t(`col.${h.header}`) }))} />
        )}

        {/* Table */}
        {!isLoading && !error && (
          <DataTable
            rows={rows}
            headers={HEADERS.map((h) => ({ key: h.key, header: t(`col.${h.header}`) }))}
          >
            {({ rows: tableRows, headers, getTableProps, getHeaderProps, getRowProps }) => (
              <TableContainer>
                <Table {...getTableProps()}>
                  <TableHead>
                    <TableRow>
                      {headers.map((header) => (
                        <TableHeader {...getHeaderProps({ header })} key={header.key}>
                          {header.header}
                        </TableHeader>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tableRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5}>{t('empty')}</TableCell>
                      </TableRow>
                    ) : (
                      tableRows.map((row) => {
                        const original = filtered.find((b) => b.blueprintId === row.id);
                        return (
                          <TableRow
                            {...getRowProps({ row })}
                            key={row.id}
                            style={{ cursor: 'pointer' }}
                            onClick={() => {
                              if (!original) return;
                              const domainParam = original.domainKeyId
                                ? `&domainKeyId=${encodeURIComponent(original.domainKeyId)}`
                                : '';
                              router.push(
                                `/${locale}/blueprint-studio?blueprintId=${encodeURIComponent(original.blueprintId)}&versionId=${encodeURIComponent(original.versionId)}${domainParam}`,
                              );
                            }}
                          >
                            {row.cells.map((cell) => (
                              <TableCell key={cell.id}>
                                {cell.info.header === 'status' ? (
                                  <Tag
                                    type={BLUEPRINT_STATUS_TAG_TYPE[cell.value as BlueprintStatus]}
                                    size="sm"
                                  >
                                    {t(`statuses.${cell.value}`)}
                                  </Tag>
                                ) : (
                                  cell.value
                                )}
                              </TableCell>
                            ))}
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DataTable>
        )}
      </div>
    </RoleGuard>
  );
}
