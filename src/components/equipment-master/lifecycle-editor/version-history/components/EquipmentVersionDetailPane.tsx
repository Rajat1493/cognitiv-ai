// =============================================================================
// EquipmentVersionDetailPane — detail pane for equipment class versions.
// Renders equipment-specific metadata (class code, criticality, etc.)
// in the same panel chrome as the lifecycle VersionDetailPane.
// =============================================================================
import React from 'react';
import type { LifecycleTemplateVersion } from '../types';
import { formatDate, formatVersion } from './formatters';
import './VersionDetailPane.scss';

export interface EquipmentVersionDetailPaneProps {
  version: LifecycleTemplateVersion | null;
  previous: LifecycleTemplateVersion | null;
  loading: boolean;
  onCopyId: (text: string) => void | Promise<void>;
  onRestore: (v: LifecycleTemplateVersion) => void;
}

export default function EquipmentVersionDetailPane({
  version,
  loading,
}: EquipmentVersionDetailPaneProps): React.ReactElement {
  if (loading) {
    return (
      <section className="lf-panel">
        <div className="vh-empty">
          <p>Loading version detail…</p>
        </div>
      </section>
    );
  }

  if (!version) {
    return (
      <section className="lf-panel">
        <div className="vh-empty">
          <div className="vh-empty__glyph" aria-hidden="true">⌖</div>
          <h3 className="vh-empty__title">Select a version</h3>
          <p className="vh-empty__body">
            Pick any row from the timeline, or look up a specific version by number.
          </p>
        </div>
      </section>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const meta = (version as any)._equipmentMeta ?? {};

  return (
    <section className="lf-panel">
      <div className="vh-detail__head">
        <div className="vh-detail__left">
          <div className="vh-detail__crumb">
            {version.is_current ? 'Current version' : 'Historical version'}
          </div>
          <div className="vh-detail__title">
            <h2>Version {formatVersion(version.version_number)}</h2>
            {version.is_current && (
              <span className="vh-vrow__tag vh-vrow__tag--current">Current</span>
            )}
          </div>
        </div>
      </div>

      <dl className="vh-meta-grid">
        <div>
          <dt className="vh-meta__label">Created</dt>
          <dd className="vh-meta__value">{formatDate(version.published_at)}</dd>
        </div>
        {version.published_by && (
          <div>
            <dt className="vh-meta__label">Created by</dt>
            <dd className="vh-meta__value">{version.published_by}</dd>
          </div>
        )}
        {meta.name && (
          <div>
            <dt className="vh-meta__label">Name</dt>
            <dd className="vh-meta__value">{meta.name}</dd>
          </div>
        )}
        {meta.classCode && (
          <div>
            <dt className="vh-meta__label">Class Code</dt>
            <dd className="vh-meta__value">{meta.classCode}</dd>
          </div>
        )}
        {meta.criticalityDefault && (
          <div>
            <dt className="vh-meta__label">Criticality</dt>
            <dd className="vh-meta__value">{meta.criticalityDefault}</dd>
          </div>
        )}
        {meta.gxpDefault != null && (
          <div>
            <dt className="vh-meta__label">GxP</dt>
            <dd className="vh-meta__value">{meta.gxpDefault ?? '—'}</dd>
          </div>
        )}
        {meta.description && (
          <div>
            <dt className="vh-meta__label">Description</dt>
            <dd className="vh-meta__value">{meta.description}</dd>
          </div>
        )}
        {meta.domainFlagDefaults?.length > 0 && (
          <div>
            <dt className="vh-meta__label">Domain Flags</dt>
            <dd className="vh-meta__value">{meta.domainFlagDefaults.join(', ')}</dd>
          </div>
        )}
        {meta.calibrationIntervalDaysDefault != null && (
          <div>
            <dt className="vh-meta__label">Cal. Interval</dt>
            <dd className="vh-meta__value">{meta.calibrationIntervalDaysDefault} days</dd>
          </div>
        )}
        {meta.pmIntervalDaysDefault != null && (
          <div>
            <dt className="vh-meta__label">PM Interval</dt>
            <dd className="vh-meta__value">{meta.pmIntervalDaysDefault} days</dd>
          </div>
        )}
        {meta.requalificationIntervalDaysDefault != null && (
          <div>
            <dt className="vh-meta__label">Requal. Interval</dt>
            <dd className="vh-meta__value">{meta.requalificationIntervalDaysDefault} days</dd>
          </div>
        )}
      </dl>

      <div className="vh-diff">
        <h3 className="vh-diff__title">Reason for change</h3>
        <p className="vh-diff__reason">{version.reason_for_change || '—'}</p>
      </div>
    </section>
  );
}
