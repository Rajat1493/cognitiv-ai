// =============================================================================
// VersionComparePane — side-by-side comparison of two published versions.
// Shows structural diff: states, properties, transitions added/removed/changed.
// =============================================================================
import React, { useMemo } from 'react';
import type {
  LifecycleTemplateVersion,
  VersionPayload,
  VersionPayloadState,
  VersionPayloadProperty,
  VersionPayloadTransition,
} from '../types';
import { formatDate, formatVersion } from './formatters';
import './VersionComparePane.scss';

type DiffStatus = 'added' | 'removed' | 'changed' | 'unchanged';

interface DiffRow {
  key: string;
  label: string;
  status: DiffStatus;
  left?: string;
  right?: string;
}

export interface VersionComparePaneProps {
  versions: LifecycleTemplateVersion[];
  versionA: LifecycleTemplateVersion | null;
  versionB: LifecycleTemplateVersion | null;
  compareId: string | null;
  onSelectCompare: (v: LifecycleTemplateVersion) => void;
  loadingA?: boolean;
  loadingB?: boolean;
}

function diffStates(a: VersionPayloadState[], b: VersionPayloadState[]): DiffRow[] {
  const mapA = new Map(a.map((s) => [s.stateCode, s]));
  const mapB = new Map(b.map((s) => [s.stateCode, s]));
  const allKeys = new Set([...mapA.keys(), ...mapB.keys()]);
  const rows: DiffRow[] = [];
  for (const key of allKeys) {
    const sA = mapA.get(key);
    const sB = mapB.get(key);
    if (!sA) {
      rows.push({ key, label: sB!.displayName || key, status: 'added', right: describe_state(sB!) });
    } else if (!sB) {
      rows.push({ key, label: sA.displayName || key, status: 'removed', left: describe_state(sA) });
    } else {
      const lDesc = describe_state(sA);
      const rDesc = describe_state(sB);
      rows.push({ key, label: sB.displayName || key, status: lDesc === rDesc ? 'unchanged' : 'changed', left: lDesc, right: rDesc });
    }
  }
  return rows;
}

function describe_state(s: VersionPayloadState): string {
  const flags: string[] = [];
  if (s.isInitial) flags.push('initial');
  if (s.isTerminal) flags.push('terminal');
  return `${s.displayName || s.stateCode}${flags.length ? ` [${flags.join(', ')}]` : ''}`;
}

function diffProperties(a: VersionPayloadProperty[], b: VersionPayloadProperty[]): DiffRow[] {
  const mapA = new Map(a.map((p) => [p.propertyCode, p]));
  const mapB = new Map(b.map((p) => [p.propertyCode, p]));
  const allKeys = new Set([...mapA.keys(), ...mapB.keys()]);
  const rows: DiffRow[] = [];
  for (const key of allKeys) {
    const pA = mapA.get(key);
    const pB = mapB.get(key);
    if (!pA) {
      rows.push({ key, label: pB!.displayName || key, status: 'added', right: describe_prop(pB!) });
    } else if (!pB) {
      rows.push({ key, label: pA.displayName || key, status: 'removed', left: describe_prop(pA) });
    } else {
      const lDesc = describe_prop(pA);
      const rDesc = describe_prop(pB);
      rows.push({ key, label: pB.displayName || key, status: lDesc === rDesc ? 'unchanged' : 'changed', left: lDesc, right: rDesc });
    }
  }
  return rows;
}

function describe_prop(p: VersionPayloadProperty): string {
  return `${p.displayName || p.propertyCode} (${p.dataType})${p.isRequired ? ' required' : ''}`;
}

function diffTransitions(a: VersionPayloadTransition[], b: VersionPayloadTransition[]): DiffRow[] {
  const mapA = new Map(a.map((t) => [t.name, t]));
  const mapB = new Map(b.map((t) => [t.name, t]));
  const allKeys = new Set([...mapA.keys(), ...mapB.keys()]);
  const rows: DiffRow[] = [];
  for (const key of allKeys) {
    const tA = mapA.get(key);
    const tB = mapB.get(key);
    if (!tA) {
      rows.push({ key, label: tB!.displayName || key, status: 'added', right: describe_trans(tB!) });
    } else if (!tB) {
      rows.push({ key, label: tA.displayName || key, status: 'removed', left: describe_trans(tA) });
    } else {
      const lDesc = describe_trans(tA);
      const rDesc = describe_trans(tB);
      rows.push({ key, label: tB.displayName || key, status: lDesc === rDesc ? 'unchanged' : 'changed', left: lDesc, right: rDesc });
    }
  }
  return rows;
}

function describe_trans(t: VersionPayloadTransition): string {
  return `${(t.fromStates || []).join(', ')} → ${t.toState}`;
}

function CompareSection({ title, rows }: { title: string; rows: DiffRow[] }) {
  const changed = rows.filter((r) => r.status !== 'unchanged');
  if (rows.length === 0) return null;

  return (
    <div className="vc-section">
      <div className="vc-section__head">
        <span>{title}</span>
        <span className="vc-section__meta">
          {changed.length} change{changed.length === 1 ? '' : 's'} / {rows.length} total
        </span>
      </div>
      <div className="vc-section__table">
        <div className="vc-row vc-row--header">
          <span className="vc-cell vc-cell--name">Name</span>
          <span className="vc-cell vc-cell--status">Status</span>
          <span className="vc-cell vc-cell--val">Version A</span>
          <span className="vc-cell vc-cell--val">Version B</span>
        </div>
        {rows.map((r) => (
          <div key={r.key} className={`vc-row vc-row--${r.status}`}>
            <span className="vc-cell vc-cell--name">
              <strong>{r.label}</strong>
              <code>{r.key}</code>
            </span>
            <span className="vc-cell vc-cell--status">
              <span className={`vc-badge vc-badge--${r.status}`}>
                {r.status === 'added' ? 'Added' : r.status === 'removed' ? 'Removed' : r.status === 'changed' ? 'Changed' : 'Same'}
              </span>
            </span>
            <span className="vc-cell vc-cell--val">{r.left ?? '—'}</span>
            <span className="vc-cell vc-cell--val">{r.right ?? '—'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function VersionComparePane({
  versions,
  versionA,
  versionB,
  compareId,
  onSelectCompare,
  loadingA,
  loadingB,
}: VersionComparePaneProps): React.ReactElement {
  const payloadA = versionA?.payload;
  const payloadB = versionB?.payload;

  const stateDiff = useMemo(
    () => payloadA && payloadB ? diffStates(payloadA.states, payloadB.states) : [],
    [payloadA, payloadB],
  );
  const propDiff = useMemo(
    () => payloadA && payloadB ? diffProperties(payloadA.properties, payloadB.properties) : [],
    [payloadA, payloadB],
  );
  const transDiff = useMemo(
    () => payloadA && payloadB ? diffTransitions(payloadA.transitions, payloadB.transitions) : [],
    [payloadA, payloadB],
  );

  const totalChanges = [...stateDiff, ...propDiff, ...transDiff].filter((r) => r.status !== 'unchanged').length;

  return (
    <section className="lf-panel vc-root">
      <div className="vc-head">
        <h2 className="vc-head__title">Compare versions</h2>
        <div className="vc-head__selectors">
          <div className="vc-selector">
            <label className="vc-selector__label">Version A (selected)</label>
            <div className="vc-selector__value">
              {versionA ? `v${formatVersion(versionA.version_number)}` : '—'}
              {versionA && <span className="vc-selector__date">{formatDate(versionA.published_at)}</span>}
            </div>
          </div>
          <span className="vc-head__vs">vs</span>
          <div className="vc-selector">
            <label className="vc-selector__label">Version B (compare with)</label>
            <select
              className="lf-select"
              value={compareId ?? ''}
              onChange={(e) => {
                const v = versions.find((x) => x.version_id === e.target.value);
                if (v) onSelectCompare(v);
              }}
            >
              <option value="">— select version —</option>
              {versions
                .filter((v) => v.version_id !== versionA?.version_id)
                .map((v) => (
                  <option key={v.version_id} value={v.version_id}>
                    v{formatVersion(v.version_number)} — {formatDate(v.published_at)}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {(loadingA || loadingB) && (
        <div className="vh-empty"><p>Loading version data…</p></div>
      )}

      {!loadingA && !loadingB && !payloadA && (
        <div className="vh-empty">
          <p>Select a version from the timeline to start comparing.</p>
        </div>
      )}

      {!loadingA && !loadingB && payloadA && !payloadB && compareId && (
        <div className="vh-empty">
          <p>Payload not available for the selected compare version.</p>
        </div>
      )}

      {!loadingA && !loadingB && payloadA && !compareId && (
        <div className="vh-empty">
          <div className="vh-empty__glyph" aria-hidden="true">⇄</div>
          <h3 className="vh-empty__title">Pick a version to compare</h3>
          <p className="vh-empty__body">
            Select a second version from the dropdown above to see structural differences.
          </p>
        </div>
      )}

      {!loadingA && !loadingB && payloadA && payloadB && (
        <div className="vc-body">
          <div className="vc-summary">
            <span className="vc-summary__count">{totalChanges}</span>
            <span>structural change{totalChanges === 1 ? '' : 's'} between v{formatVersion(versionA!.version_number)} and v{formatVersion(versionB!.version_number)}</span>
          </div>
          <CompareSection title="States" rows={stateDiff} />
          <CompareSection title="Properties" rows={propDiff} />
          <CompareSection title="Transitions" rows={transDiff} />
          {totalChanges === 0 && (
            <div className="vh-empty">
              <p>These two versions are structurally identical.</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
