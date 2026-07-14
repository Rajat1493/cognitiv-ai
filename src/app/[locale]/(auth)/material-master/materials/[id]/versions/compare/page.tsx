'use client';

import { use } from 'react';
import useSWR from 'swr';
import { useSearchParams } from 'next/navigation';
import HeaderCard from '@/components/material-master/HeaderCard';
import Button from '@/components/material-master/Button';
import Icon from '@/components/material-master/Icon';
import StatusPill from '@/components/material-master/StatusPill';
import { compareVersions } from '@/lib/api/materials';
import { DEFAULT_TENANT_ID, DEFAULT_SITE_ID } from '@/lib/api/material-client';
import type { MaterialVersionCompareResponse } from '@/lib/types/material';

export default function CompareVersionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: materialId } = use(params);
  const search = useSearchParams();
  const tenantId = search.get('tenantId') ?? DEFAULT_TENANT_ID;
  const siteId = search.get('siteId') ?? DEFAULT_SITE_ID;
  const versionA = search.get('a');
  const versionB = search.get('b');

  const { data, error, isLoading } = useSWR<MaterialVersionCompareResponse>(
    versionA && versionB ? ['compare', materialId, tenantId, siteId, versionA, versionB] : null,
    () => compareVersions(materialId, tenantId, siteId, versionA!, versionB!),
  );

  if (!versionA || !versionB) {
    return (
      <div className="bo-page">
        <div className="bo-alert bo-alert--warning">
          <div>
            <div className="bo-alert__title">Missing version IDs</div>
            <div>Select two versions from the material detail page to compare.</div>
          </div>
        </div>
        <Button
          as="a"
          href={`/material-master/materials/${materialId}?tenantId=${tenantId}&siteId=${siteId}`}
          variant="tertiary"
        >
          Back to material
        </Button>
      </div>
    );
  }

  if (isLoading)
    return (
      <div className="bo-page">
        <div className="bo-empty">Comparing versions…</div>
      </div>
    );
  if (error)
    return (
      <div className="bo-page">
        <div className="bo-alert bo-alert--error">
          <div>
            <div className="bo-alert__title">Failed to compare versions</div>
            <div>{(error as Error)?.message ?? 'Unknown error'}</div>
          </div>
        </div>
      </div>
    );
  if (!data) return null;

  const changes = data.changes ?? [];

  return (
    <div className="bo-page">
      <h1 className="bo-page-title">Version comparison</h1>

      <HeaderCard
        crumbs={[
          { label: 'Materials', href: '/' },
          {
            label: 'material',
            href: `/material-master/materials/${materialId}?tenantId=${tenantId}&siteId=${siteId}`,
          },
          { label: 'Compare' },
        ]}
        actions={
          <>
            <StatusPill kind="info">A · v{data.v1Number}</StatusPill>
            <span style={{ color: 'var(--bo-muted)', fontSize: 12 }}>vs</span>
            <StatusPill kind="info">B · v{data.v2Number}</StatusPill>
            <span className="bo-meta">
              · {changes.length} differing field{changes.length === 1 ? '' : 's'}
            </span>
          </>
        }
      />

      {/* Version summary cards */}
      <div className="bo-grid bo-grid--two" style={{ marginTop: 0, marginBottom: 16 }}>
        <div className="bo-card" style={{ padding: 16 }}>
          <div className="bo-eyebrow" style={{ marginBottom: 6 }}>Version A</div>
          <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>v{data.v1Number}</div>
          <div className="bo-meta bo-mono" style={{ fontSize: 12 }}>{data.v1Id}</div>
        </div>
        <div className="bo-card" style={{ padding: 16 }}>
          <div className="bo-eyebrow" style={{ marginBottom: 6 }}>Version B</div>
          <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>v{data.v2Number}</div>
          <div className="bo-meta bo-mono" style={{ fontSize: 12 }}>{data.v2Id}</div>
        </div>
      </div>

      <div className="bo-card bo-section-card">
        <div className="bo-section-card__head">
          <div className="bo-section-card__title">Field-level diff</div>
        </div>
        <div className="bo-section-card__body" style={{ padding: 0 }}>
          {changes.length === 0 ? (
            <div className="bo-empty">
              <div className="bo-empty__title">No differences</div>
              <div className="bo-empty__desc">
                The two versions have identical values across all comparable fields.
              </div>
            </div>
          ) : (
            <table className="bo-diff-table">
              <thead>
                <tr>
                  <th style={{ width: '30%' }}>Field</th>
                  <th>Version A</th>
                  <th>Version B</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((c) => (
                  <tr key={c.fieldName} className="is-changed">
                    <td className="bo-diff-table__field">{c.fieldName}</td>
                    <td className="bo-diff-cell">{c.v1Value ?? '—'}</td>
                    <td className="bo-diff-cell">{c.v2Value ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Button
        as="a"
        href={`/material-master/materials/${materialId}?tenantId=${tenantId}&siteId=${siteId}`}
        variant="ghost"
        iconLeft={<Icon name="arrowLeft" size={14} />}
      >
        Back to material
      </Button>
    </div>
  );
}
