import * as React from 'react';
import Link from 'next/link';
import StatusPill, { statusKindFromVersion } from './StatusPill';
import type { MaterialSummaryResponse } from '@/lib/types/material';
import './MaterialListItem.scss';

export default function MaterialListItem({
  material,
  hrefBuilder,
}: {
  material: MaterialSummaryResponse;
  hrefBuilder: (m: MaterialSummaryResponse) => string;
}) {
  const sourceLabel = material.sourceSystem ?? 'PLATFORM';
  const sourceClass =
    sourceLabel === 'PLATFORM'
      ? 'bo-list-item__source--app'
      : 'bo-list-item__source--erp';
  const status = material.isActive
    ? material.hasDraft
      ? 'draft'
      : 'effective'
    : 'discarded';
  const statusLabel = material.isActive
    ? material.hasDraft
      ? 'Draft'
      : 'Effective'
    : 'Archived';
  const versionLabel = material.hasDraft
    ? (material.draftVersionNumber ?? material.currentVersionNumber ?? '—')
    : (material.currentVersionNumber ?? '—');
  const modifiedAt = material.lastEditedAt ?? material.updatedAt;

  return (
    <Link href={hrefBuilder(material)} className="bo-list-item-link">
      <div className="bo-list-item">
        <div className="bo-list-item__code">{material.materialCode}</div>
        <div>
          <div className="bo-list-item__name">{material.name}</div>
          <div className="bo-list-item__type">{material.materialType}</div>
        </div>
        <div className={`bo-list-item__source ${sourceClass}`}>{sourceLabel}</div>
        <div className="bo-list-item__uom">{material.baseUom}</div>
        <div>
          <StatusPill kind={statusKindFromVersion(status.toUpperCase()) || 'neutral'}>
            {statusLabel} · {versionLabel}
          </StatusPill>
        </div>
        <div className="bo-list-item__modified">
          {modifiedAt ? new Date(modifiedAt).toLocaleString('en-GB') : '—'}
        </div>
        <div className="bo-list-item__chev">→</div>
      </div>
    </Link>
  );
}
