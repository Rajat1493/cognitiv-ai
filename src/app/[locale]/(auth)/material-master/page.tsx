'use client';

import { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import Icon from '@/components/material-master/Icon';
import Button from '@/components/material-master/Button';
import { SearchInput, Select } from '@/components/material-master/Input';
import MaterialListItem from '@/components/material-master/MaterialListItem';
import CreateMaterialPanel from '@/components/material-master/CreateMaterialPanel';
import { useToast } from '@/components/material-master/Toaster';
import { listMaterials } from '@/lib/api/materials';
import { DEFAULT_TENANT_ID, DEFAULT_SITE_ID } from '@/lib/api/material-client';
import {
  MATERIAL_TYPES,
  PHYSICAL_STATES,
  SOURCE_SYSTEMS,
  type ListMaterialsParams,
  type MaterialSummaryResponse,
  type PagedResponse,
} from '@/lib/types/material';

export default function MaterialMasterPage() {
  const [tenantId] = useState(DEFAULT_TENANT_ID);
  const [siteId] = useState(DEFAULT_SITE_ID);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'updatedAt' | 'createdAt' | 'materialCode' | 'name'>(
    'updatedAt',
  );
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [createOpen, setCreateOpen] = useState(false);

  const toast = useToast();

  const params: ListMaterialsParams = {
    tenantId,
    siteId,
    page,
    size,
    sortBy,
    sortDir: 'desc',
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(typeFilter !== 'All'
      ? { materialType: typeFilter as ListMaterialsParams['materialType'] }
      : {}),
    ...(stateFilter !== 'All'
      ? { physicalState: stateFilter as ListMaterialsParams['physicalState'] }
      : {}),
    ...(sourceFilter !== 'All'
      ? { sourceSystem: sourceFilter as ListMaterialsParams['sourceSystem'] }
      : {}),
    ...(statusFilter !== 'All'
      ? { isActive: statusFilter !== 'Archived' }
      : {}),
  };

  const { data, error, isLoading, mutate } = useSWR<PagedResponse<MaterialSummaryResponse>>(
    ['materials', params],
    () => listMaterials(params),
    { keepPreviousData: true },
  );

  const visible = data?.content ?? [];
  const existingCodes = visible.map((m) => m.materialCode);

  const hrefBuilder = (m: MaterialSummaryResponse) =>
    `/material-master/materials/${m.id}?tenantId=${m.tenantId}&siteId=${m.siteId}`;

  return (
    <div className="bo-page">
      <h1 className="bo-page-title">Material Master</h1>

      <div className="bo-card bo-header-card">
        <div className="bo-header-row">
          <div className="bo-crumb">
            <Icon name="cube" size={18} className="bo-crumb__chev" />
            <span>Materials</span>
            {/* <span className="bo-meta" style={{ marginLeft: 12 }}>
              tenant <span className="bo-mono">{tenantId.slice(0, 8)}…</span> · site{' '}
              <span className="bo-mono">{siteId.slice(0, 8)}…</span>
            </span> */}
          </div>
          <div className="bo-header-actions">
            {/* <NotificationBell /> */}
            <Link
              href="/material-master/admin/lifecycle-config"
              className="bo-btn bo-btn--ghost bo-btn--md"
              title="Admin"
            >
              <Icon name="settings" size={14} />
              <span>Admin</span>
            </Link>
            {/* <Button
              variant="ghost"
              size="md"
              iconLeft={<Icon name="filter" size={14} />}
              onClick={() => setTenantSiteOpen((v) => !v)}
            >
              Tenant / site
            </Button> */}
            <Button
              variant="subtle"
              size="md"
              iconLeft={<Icon name="upload" size={14} />}
              onClick={() => toast.push('ERP sync queued')}
            >
              Sync from ERP
            </Button>
            <Button
              variant="tertiary"
              size="md"
              iconLeft={<Icon name="plus" size={14} />}
              onClick={() => setCreateOpen(true)}
            >
              Create Material
            </Button>
          </div>
        </div>
        {/* tenantSiteOpen && (
          <div
            style={{
              padding: '12px 16px 4px',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 16,
              borderTop: '1px solid var(--bo-line-2)',
              marginTop: 8,
            }}
          >
            <Input
              label="Tenant ID"
              value={tenantId}
              onChange={(e) => {
                setTenantId(e.target.value);
                setPage(0);
              }}
              className="bo-mono"
            />
            <Input
              label="Site ID"
              value={siteId}
              onChange={(e) => {
                setSiteId(e.target.value);
                setPage(0);
              }}
              className="bo-mono"
            />
          </div>
        ) */}
      </div>

      <div className="bo-card bo-filter-bar">
        <SearchInput
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          placeholder="Search by code or name…"
          label="Search"
        />
        <Select
          label="Status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
          }}
        >
          <option>All</option>
          <option>Active</option>
          <option>Archived</option>
        </Select>
        <Select
          label="Type"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(0);
          }}
        >
          <option>All</option>
          {MATERIAL_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
        <Select
          label="Physical state"
          value={stateFilter}
          onChange={(e) => {
            setStateFilter(e.target.value);
            setPage(0);
          }}
        >
          <option>All</option>
          {PHYSICAL_STATES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
        <Select
          label="Source"
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(0);
          }}
        >
          <option>All</option>
          {SOURCE_SYSTEMS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      {error && (
        <div className="bo-alert bo-alert--warning">
          <div>
            <div className="bo-alert__title">Backend not reachable</div>
            <div>
              Showing local UI only — start the API at{' '}
              <code className="bo-mono">NEXT_PUBLIC_API_BASE_URL</code> to see live data.
            </div>
          </div>
        </div>
      )}

      <div className="bo-card">
        <div className="bo-list-header">
          <span>Code</span>
          <span>Name · Type</span>
          <span>Source</span>
          <span>UoM</span>
          <span>Status · Version</span>
          <span>Modified</span>
          <span></span>
        </div>
        <div className="bo-list-body">
          {isLoading && !data ? (
            <div className="bo-empty">
              <div className="bo-empty__title">Loading…</div>
            </div>
          ) : visible.length === 0 ? (
            <div className="bo-empty">
              <div className="bo-empty__icon">
                <Icon name="cube" size={24} color="var(--bo-muted-2)" />
              </div>
              <div className="bo-empty__title">No materials yet</div>
              <div className="bo-empty__desc">
                Create the first material in this tenant. ERP-mastered materials sync
                automatically; PLATFORM-native materials are added manually here.
              </div>
              <div className="bo-empty__action">
                <Button
                  variant="primary"
                  size="md"
                  iconLeft={<Icon name="plus" size={14} />}
                  onClick={() => setCreateOpen(true)}
                >
                  Create Material
                </Button>
              </div>
            </div>
          ) : (
            visible.map((m) => (
              <MaterialListItem key={m.id} material={m} hrefBuilder={hrefBuilder} />
            ))
          )}
        </div>
        {data && data.totalPages > 0 && (
          <div className="bo-list-foot">
            <div>
              {data.totalElements} result{data.totalElements === 1 ? '' : 's'} · page{' '}
              {data.page + 1} of {data.totalPages || 1}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="bo-meta">Page size:</span>
              <select
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value));
                  setPage(0);
                }}
                className="bo-mono"
                style={{
                  border: '1px solid var(--bo-line)',
                  borderRadius: 8,
                  padding: '4px 8px',
                  background: 'var(--bo-white)',
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <Button
                size="sm"
                variant="ghost"
                disabled={data.page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </Button>
              <span className="bo-meta">
                {data.page + 1} / {data.totalPages || 1}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={data.last}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <Button
          variant="ghost"
          size="sm"
          iconLeft={<Icon name="refresh" size={12} />}
          onClick={() => mutate()}
        >
          Refresh
        </Button>
        <Select
          label={undefined}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
        >
          <option value="updatedAt">Modified (newest)</option>
          <option value="createdAt">Created (newest)</option>
          <option value="materialCode">Code (A→Z)</option>
          <option value="name">Name (A→Z)</option>
        </Select>
      </div>

      <CreateMaterialPanel
        open={createOpen}
        tenantId={tenantId}
        siteId={siteId}
        existingCodes={existingCodes}
        onClose={() => setCreateOpen(false)}
        onCreated={(m) => {
          setCreateOpen(false);
          mutate();
          toast.push(`"${m.name}" created · Draft v1.0`);
        }}
      />
    </div>
  );
}

