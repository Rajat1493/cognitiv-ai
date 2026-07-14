// =============================================================================
// VersionDetailPane — Story #1F AC3 / AC4
// Full metadata + diff vs. previous version for one selected version.
// =============================================================================
import React from 'react';
import type { DiffEntry, LifecycleTemplateVersion } from '../types';
import { formatDate, formatVersion } from './formatters';
import './VersionDetailPane.scss';

export interface VersionDetailPaneProps {
  version: LifecycleTemplateVersion | null;
  previous: LifecycleTemplateVersion | null;
  loading?: boolean;
  onCopyId: (versionId: string) => void | Promise<void>;
  onRestore: (v: LifecycleTemplateVersion) => void;
}

function DiffGroup({ title, items }: { title: string; items: DiffEntry[] }): React.ReactElement | null {
  if (!items || items.length === 0) return null;
  return (
    <div className="vh-diff__group">
      <div className="vh-diff__group-head">
        <span>{title}</span>
        <span className="vh-diff__group-meta">
          {items.length} change{items.length === 1 ? '' : 's'}
        </span>
      </div>
      {items.map((it, i) => (
        <div key={`${it.code}-${i}`} className="vh-diff__row">
          <span className={`vh-diff__op vh-diff__op--${it.op}`}>
            {it.op === 'add' ? 'Added' : it.op === 'mod' ? 'Changed' : 'Removed'}
          </span>
          <div className="vh-diff__what">
            <strong>{it.label}</strong>
            <code>{it.code}</code>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function VersionDetailPane({
  version,
  previous,
  loading,
  onCopyId,
  onRestore,
}: VersionDetailPaneProps): React.ReactElement {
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
            Pick any row from the timeline, or look up a specific version by number or id.
          </p>
        </div>
      </section>
    );
  }

  const d = version.diff_from_prev;
  const totalChanges = d ? d.states.length + d.properties.length + d.transitions.length : 0;

  return (
    <section className="lf-panel">
      <div className="vh-detail__head">
        <div className="vh-detail__left">
          <div className="vh-detail__crumb">
            {version.is_current ? 'Current published version' : 'Historical version'}
          </div>
          <div className="vh-detail__title">
            <h2>Version {formatVersion(version.version_number)}</h2>
            {version.is_current && (
              <span className="vh-vrow__tag vh-vrow__tag--current">Current</span>
            )}
            <span className="vh-detail__id">{version.version_id}</span>
          </div>
        </div>
        {/* <div className="vh-detail__actions">
          <button
            type="button"
            className="lf-btn lf-btn--ghost lf-btn--sm"
            onClick={() => onCopyId(version.version_id)}
          >
            Copy id
          </button>
          <button type="button" className="lf-btn lf-btn--ghost lf-btn--sm">
            Download JSON
          </button>
          <button
            type="button"
            className="lf-btn lf-btn--secondary lf-btn--sm"
            onClick={() => onRestore(version)}
            disabled={version.is_current}
            title={version.is_current
              ? 'This is the current version.'
              : 'Open editor with this version as the base.'}
          >
            Restore as draft
          </button>
        </div> */}
      </div>

      <dl className="vh-meta-grid">
        <div>
          <dt className="vh-meta__label">Published</dt>
          <dd className="vh-meta__value">{formatDate(version.published_at)}</dd>
        </div>
        {version.published_by && (
          <div>
            <dt className="vh-meta__label">Published by</dt>
            <dd className="vh-meta__value">
              {version.published_by}
            </dd>
          </div>
        )}
        <div>
          <dt className="vh-meta__label">Topology</dt>
          <dd className="vh-meta__value">
            {version.state_count} states · {version.property_count} props · {version.transition_count} transitions
          </dd>
        </div>
      </dl>

      <div className="vh-diff">
        <h3 className="vh-diff__title">Reason for change</h3>
        <p className="vh-diff__reason">{version.reason_for_change}</p>

        {d && (
          <>
            <h3 className="vh-diff__title vh-diff__title--spaced">
              Δ vs. v{previous ? formatVersion(previous.version_number) : '—'}
            </h3>
            <DiffGroup title="States"      items={d.states} />
            <DiffGroup title="Properties"  items={d.properties} />
            <DiffGroup title="Transitions" items={d.transitions} />
            {totalChanges === 0 && (
              <p className="vh-diff__empty">
                Metadata-only publish — no structural changes vs. v{previous ? formatVersion(previous.version_number) : '—'}.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
