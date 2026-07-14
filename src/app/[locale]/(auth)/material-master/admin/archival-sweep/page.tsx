'use client';

import * as React from 'react';
import Link from 'next/link';
import HeaderCard from '@/components/material-master/HeaderCard';
import StatusPill from '@/components/material-master/StatusPill';
import Button from '@/components/material-master/Button';
import Icon from '@/components/material-master/Icon';
import PendingBackendNotice from '@/components/material-master/PendingBackendNotice';

export default function ArchivalSweepPage() {
  return (
    <>
      <h1 className="bo-page-title" style={{ marginTop: 0 }}>
        Archival sweep
      </h1>
      <HeaderCard
        crumbs={[{ label: 'Admin' }, { label: 'Archival sweep' }]}
        actions={
          <Button variant="tertiary" size="md" iconLeft={<Icon name="refresh" size={14} />} disabled>
            Run sweep now
          </Button>
        }
      />

      <div className="bo-alert bo-alert--info" style={{ marginBottom: 16 }}>
        <Icon name="alert" size={16} />
        <div>
          <div className="bo-alert__title">Dry-run only in v1</div>
          <div>
            Sweep produces candidate reports and emails but does NOT archive any versions.
            Live archival ships in v2 once lots integration is complete.
          </div>
        </div>
      </div>

      <PendingBackendNotice
        endpoints={[
          'GET  /api/v1/admin/archival-sweep/config?tenantId=…',
          'PATCH /api/v1/admin/archival-sweep/config/{configId}',
          'GET  /api/v1/admin/archival-sweep/runs?tenantId=…',
          'GET  /api/v1/admin/archival-sweep/runs/{runId}',
          'POST /api/v1/admin/archival-sweep/run-now (v2+)',
        ]}
        rationale="Per UI spec §12 (MM-C12). The sweep runs server-side on a cadence; UI just displays results and configures the signing account."
      />

      <div className="bo-card bo-section-card">
        <div className="bo-section-card__head">
          <div className="bo-section-card__title">Configuration</div>
        </div>
        <div className="bo-section-card__body">
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <div className="bo-label">Signing account</div>
              <div className="bo-meta" style={{ paddingTop: 8 }}>
                Configure under{' '}
                <Link
                  href="/material-master/admin/lifecycle-config"
                  style={{
                    color: 'var(--bo-accent, #3b82f6)',
                    textDecoration: 'underline',
                  }}
                >
                  Lifecycle configuration
                </Link>{' '}
                · &quot;Archival sweep signing&quot;. When NULL the sweep runs unsigned with{' '}
                <span className="bo-mono">change_source = system_archival_sweep</span>.
              </div>
            </div>
            <div>
              <div className="bo-label">Cadence</div>
              <div style={{ paddingTop: 8 }} className="bo-mono">
                Daily, off-peak (read-only in v1)
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bo-card bo-section-card">
        <div className="bo-section-card__head">
          <div className="bo-section-card__title">Recent runs</div>
        </div>
        <div className="bo-section-card__body">
          <table className="bo-diff-table">
            <thead>
              <tr>
                <th>Run started</th>
                <th>Mode</th>
                <th>Candidates</th>
                <th>Would-be archived</th>
                <th>Skipped</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6}>
                  <div className="bo-empty" style={{ padding: '32px 16px' }}>
                    <div className="bo-empty__title">No runs yet</div>
                    <div className="bo-empty__desc">
                      Once the backend exposes the sweep, recent runs will appear here.
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div style={{ marginTop: 8 }}>
            <StatusPill kind="warning" showIcon={false}>
              v1: dry-run only
            </StatusPill>
          </div>
        </div>
      </div>
    </>
  );
}
