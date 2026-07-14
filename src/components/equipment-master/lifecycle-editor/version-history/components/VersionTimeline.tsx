// =============================================================================
// VersionTimeline — Story #1F AC1
// Reverse-chronological list of versions with publish metadata, change-count
// chips, and a single selectable row driving the detail pane.
// =============================================================================
import React from 'react';
import type { LifecycleTemplateVersion, VersionDiff } from '../types';
import { formatDate, formatRelative, formatVersion } from './formatters';
import './VersionTimeline.scss';

export interface VersionTimelineProps {
  versions: LifecycleTemplateVersion[];
  selectedId: string | null;
  onSelect: (v: LifecycleTemplateVersion) => void;
}

interface DiffSummary { add: number; mod: number; rem: number; total: number; }

function summarize(d: VersionDiff | null): DiffSummary {
  if (!d) return { add: 0, mod: 0, rem: 0, total: 0 };
  const all = [...d.states, ...d.properties, ...d.transitions];
  return {
    add: all.filter((x) => x.op === 'add').length,
    mod: all.filter((x) => x.op === 'mod').length,
    rem: all.filter((x) => x.op === 'rem').length,
    total: all.length,
  };
}

export default function VersionTimeline({
  versions,
  selectedId,
  onSelect,
}: VersionTimelineProps): React.ReactElement {
  return (
    <ul className="vh-timeline" role="list">
      {versions.map((v) => {
        const d = summarize(v.diff_from_prev);
        const selected = v.version_id === selectedId;
        const classes = [
          'vh-vrow',
          selected ? 'is-selected' : '',
          v.is_current ? 'is-current' : '',
          v.is_archived ? 'is-archived' : '',
        ].filter(Boolean).join(' ');
        return (
          <li
            key={v.version_id}
            className={classes}
            onClick={() => onSelect(v)}
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(v); }
            }}
          >
            <div className="vh-vrow__dot" title={`v${formatVersion(v.version_number)}`}>
              v{formatVersion(v.version_number)}
            </div>
            <div className="vh-vrow__body">
              <div className="vh-vrow__topline">
                <span className="vh-vrow__num">Version {formatVersion(v.version_number)}</span>
                {v.is_current && (
                  <span className="vh-vrow__tag vh-vrow__tag--current">Current</span>
                )}
                {/* <span className={`vh-vrow__tag vh-vrow__tag--${v.kind}`}>{v.kind}</span> */}
                {v.is_archived && (
                  <span className="vh-vrow__tag vh-vrow__tag--archived">Archived</span>
                )}
                {d.total > 0 && (
                  <span className="vh-vrow__changes">
                    {d.add > 0 && <span className="vh-changedot vh-changedot--add">+{d.add}</span>}
                    {d.mod > 0 && <span className="vh-changedot vh-changedot--mod">~{d.mod}</span>}
                    {d.rem > 0 && <span className="vh-changedot vh-changedot--rem">−{d.rem}</span>}
                  </span>
                )}
              </div>
              <p className="vh-vrow__reason">{v.reason_for_change}</p>
              <div className="vh-vrow__meta">
                {v.published_by && <><strong>{v.published_by}</strong><span>·</span></>}
                <span>{formatDate(v.published_at)}</span>
                <span>·</span>
                <span>{formatRelative(v.published_at)}</span>
              </div>
              <div className="vh-vrow__id">{v.version_id}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
