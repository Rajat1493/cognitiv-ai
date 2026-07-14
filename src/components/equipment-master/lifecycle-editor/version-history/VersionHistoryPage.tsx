// =============================================================================
// VersionHistoryPage — Shared version history full-page component.
// Used by both lifecycle templates and equipment classes.
// Customizable via adapter props (data fetching, breadcrumbs, detail rendering).
// =============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import type {
  LifecycleTemplateVersion,
  VersionHistoryTemplate,
} from './types';
import {
  getVersion as defaultGetVersion,
  listVersions as defaultListVersions,
  restoreVersionAsDraft,
} from './api/versionHistoryApi';
import VersionLookupBar from './components/VersionLookupBar';
import VersionTimeline from './components/VersionTimeline';
import VersionDetailPane from './components/VersionDetailPane';
import VersionComparePane from './components/VersionComparePane';
import RestoreVersionDialog from './components/RestoreVersionDialog';
import { formatVersion } from './components/formatters';
import './VersionHistoryPage.scss';

// ── Adapter interfaces ──────────────────────────────────────────────────────
export interface VersionFilterParams {
  reasonSearch?: string;
  fromDate?: string;
  toDate?: string;
  createdBy?: string;
}

export type ListVersionsFn = (id: string, filters?: VersionFilterParams) => Promise<{
  template: VersionHistoryTemplate;
  versions: LifecycleTemplateVersion[];
}>;

export type GetVersionFn = (
  id: string,
  selector: { version_id?: string; version_number?: number },
) => Promise<LifecycleTemplateVersion>;

export interface VersionHistoryPageProps {
  /** Primary id — either equipment class id or lifecycle template id. */
  templateId: string;
  /** Display name of the equipment class (used in breadcrumbs/header). */
  equipmentClassName?: string;
  /** Called when the back button is clicked. */
  onClose?: () => void;
  /** Called after a successful restore — host should navigate to the editor. */
  onRestoredAsDraft?: (baseVersionNumber: number) => void;

  // ── Customization ─────────────────────────────────────────────────────
  /** Override breadcrumb segments. Defaults to lifecycle breadcrumbs. */
  breadcrumbs?: string[];
  /** Custom list-versions fetcher. Defaults to lifecycle API. */
  listVersionsFn?: ListVersionsFn;
  /** Custom get-single-version fetcher. Defaults to lifecycle API. */
  getVersionFn?: GetVersionFn;
  /** Custom detail pane renderer. When provided, replaces default VersionDetailPane. */
  renderDetailPane?: (props: {
    version: LifecycleTemplateVersion | null;
    previous: LifecycleTemplateVersion | null;
    loading: boolean;
    onCopyId: (text: string) => void | Promise<void>;
    onRestore: (v: LifecycleTemplateVersion) => void;
  }) => React.ReactNode;
  /** Custom compare pane renderer. When provided, replaces default VersionComparePane. */
  renderComparePane?: (props: {
    versions: LifecycleTemplateVersion[];
    versionA: LifecycleTemplateVersion | null;
    versionB: LifecycleTemplateVersion | null;
    compareId: string | null;
    onSelectCompare: (v: LifecycleTemplateVersion) => void;
    loadingA: boolean;
    loadingB: boolean;
  }) => React.ReactNode;
  /** Hide the compare button. */
  hideCompare?: boolean;
  /** Hide the restore-as-draft functionality. */
  hideRestore?: boolean;
  /** Show filter bar (reason search, date range, createdBy). */
  showFilters?: boolean;
  /** Hide the version lookup / jump-to-version bar. */
  hideLookupBar?: boolean;
}

export default function VersionHistoryPage({
  templateId,
  equipmentClassName,
  onClose,
  onRestoredAsDraft,
  breadcrumbs: customBreadcrumbs,
  listVersionsFn = defaultListVersions,
  getVersionFn = defaultGetVersion,
  renderDetailPane,
  renderComparePane,
  hideCompare = false,
  hideRestore = false,
  showFilters = false,
  hideLookupBar = false,
}: VersionHistoryPageProps): React.ReactElement {
  const [template, setTemplate] = useState<VersionHistoryTemplate | null>(null);
  const [versions, setVersions] = useState<LifecycleTemplateVersion[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [versionDetail, setVersionDetail] = useState<LifecycleTemplateVersion | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareId, setCompareId] = useState<string | null>(null);
  const [compareDetail, setCompareDetail] = useState<LifecycleTemplateVersion | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<LifecycleTemplateVersion | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'info' | 'error'; msg: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // ── Filter state ──────────────────────────────────────────────────────
  const [reasonSearch, setReasonSearch] = useState('');
  const [debouncedReason, setDebouncedReason] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [createdBy, setCreatedBy] = useState('');
  const [debouncedCreatedBy, setDebouncedCreatedBy] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedReason(reasonSearch), 300);
    return () => clearTimeout(t);
  }, [reasonSearch]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedCreatedBy(createdBy), 300);
    return () => clearTimeout(t);
  }, [createdBy]);

  const activeFilters: VersionFilterParams | undefined = showFilters
    ? {
        reasonSearch: debouncedReason || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        createdBy: debouncedCreatedBy || undefined,
      }
    : undefined;

  useEffect(() => {
    let alive = true;
    listVersionsFn(templateId, activeFilters)
      .then((res) => {
        if (!alive) return;
        if (equipmentClassName) {
          res.template.classDisplayName = equipmentClassName;
        }
        setTemplate(res.template);
        setVersions(res.versions);
        setSelectedId(res.versions[0]?.version_id ?? null);
      })
      .catch((err: Error) => {
        if (alive) setLoadError(err.message);
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId, equipmentClassName, listVersionsFn, debouncedReason, fromDate, toDate, debouncedCreatedBy]);

  // Fetch full version detail when selection changes
  useEffect(() => {
    if (!selectedId) { setVersionDetail(null); return; }
    let alive = true;
    setDetailLoading(true);
    const selectedVersion = versions.find((v) => v.version_id === selectedId);
    const versionNumber = selectedVersion?.version_number;
    getVersionFn(templateId, { version_id: selectedId, version_number: versionNumber })
      .then((detail) => {
        if (alive) setVersionDetail(detail);
      })
      .catch(() => {
        // Fall back to the list-level data if detail fetch fails
        if (alive) setVersionDetail(selectedVersion ?? null);
      })
      .finally(() => { if (alive) setDetailLoading(false); });
    return () => { alive = false; };
  }, [selectedId, templateId, versions, getVersionFn]);

  // Fetch compare version detail
  useEffect(() => {
    if (!compareId || !compareMode) { setCompareDetail(null); return; }
    let alive = true;
    setCompareLoading(true);
    const compareVersion = versions.find((v) => v.version_id === compareId);
    const versionNumber = compareVersion?.version_number;
    getVersionFn(templateId, { version_id: compareId, version_number: versionNumber })
      .then((detail) => { if (alive) setCompareDetail(detail); })
      .catch(() => { if (alive) setCompareDetail(compareVersion ?? null); })
      .finally(() => { if (alive) setCompareLoading(false); });
    return () => { alive = false; };
  }, [compareId, compareMode, templateId, versions, getVersionFn]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const selected = useMemo(
    () => versions.find((v) => v.version_id === selectedId) ?? null,
    [versions, selectedId],
  );
  const prev = useMemo(() => {
    if (!selected) return null;
    return versions.find((v) => v.version_number === selected.version_number - 1) ?? null;
  }, [versions, selected]);

  const copyId = async (text: string): Promise<void> => {
    try {
      await navigator.clipboard?.writeText(text);
      setToast({ kind: 'info', msg: `Copied ${text}` });
    } catch {
      setToast({ kind: 'error', msg: 'Copy failed' });
    }
  };

  const confirmRestore = async (
    v: LifecycleTemplateVersion,
    reason: string,
  ): Promise<void> => {
    try {
      const { draft_base_version } = await restoreVersionAsDraft(templateId, {
        version_id: v.version_id,
        reason_for_change: reason,
      });
      setRestoreTarget(null);
      setToast({ kind: 'success', msg: `v${formatVersion(v.version_number)} loaded into editor as draft` });
      onRestoredAsDraft?.(draft_base_version);
    } catch (err) {
      setToast({ kind: 'error', msg: (err as Error).message });
    }
  };

  if (loadError) {
    return (
      <div className="vh-root vh-root--error">
        <p>{loadError}</p>
      </div>
    );
  }
  if (!template) {
    return (
      <div className="vh-root vh-root--loading">
        <p>Loading version history…</p>
      </div>
    );
  }

  const defaultBreadcrumbs = template
    ? ['Equipment Manager', 'Equipment Classes', template.classDisplayName, 'Lifecycle Template', 'Version History']
    : ['Version History'];
  const breadcrumbs = customBreadcrumbs ?? defaultBreadcrumbs;

  if (versions.length === 0) {
    return (
      <div className="vh-root">
        <header className="vh-header">
          <button
            type="button"
            className="lf-btn-reset vh-header__back"
            aria-label="Back"
            onClick={onClose}
          >
            ←
          </button>
          <div className="vh-header__main">
            <div className="vh-header__crumbs">
              {breadcrumbs.map((crumb, i) => (
                <span key={i}>{crumb}</span>
              ))}
            </div>
            <div className="vh-header__title">
              <h1>{template.name}</h1>
              <span className="vh-header__class">
                for <strong>{template.classDisplayName}</strong>
              </span>
              <span
                className={`vh-header__pill ${template.isActive ? 'vh-header__pill--active' : 'vh-header__pill--archived'}`}
              >
                {template.isActive ? 'Active' : 'Archived'}
              </span>
            </div>
          </div>
          <div className="vh-header__actions">
            <button type="button" className="lf-btn lf-btn--secondary" onClick={onClose}>
              Back
            </button>
          </div>
        </header>
        <div className="vh-empty">
          <p>No versions available.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="vh-root">
      <header className="vh-header">
        <button
          type="button"
          className="lf-btn-reset vh-header__back"
          aria-label="Back"
          onClick={onClose}
        >
          ←
        </button>
        <div className="vh-header__main">
          <div className="vh-header__crumbs">
            {breadcrumbs.map((crumb, i) => (
              <span key={i}>{crumb}</span>
            ))}
          </div>
          <div className="vh-header__title">
            <h1>{template.name}</h1>
            <span className="vh-header__class">
              for <strong>{template.classDisplayName}</strong>
            </span>
            <span
              className={`vh-header__pill ${template.isActive ? 'vh-header__pill--active' : 'vh-header__pill--archived'}`}
            >
              {template.isActive ? 'Active' : 'Archived'}
            </span>
          </div>
        </div>
        <div className="vh-header__actions">
          {!hideCompare && (
            <button
              type="button"
              className={`lf-btn ${compareMode ? 'lf-btn--primary' : 'lf-btn--ghost'}`}
              onClick={() => {
                setCompareMode(!compareMode);
                if (compareMode) { setCompareId(null); setCompareDetail(null); }
              }}
            >
              {compareMode ? 'Exit compare' : 'Compare versions'}
            </button>
          )}
        </div>
      </header>

      {/* ── Filter bar ───────────────────────────────────────────────── */}
      {showFilters && (
        <div className="vh-filters">
          <div className="vh-filters__field">
            <label className="vh-filters__label">Search reason</label>
            <input
              className="lf-input"
              type="text"
              placeholder="Search by reason for change…"
              value={reasonSearch}
              onChange={(e) => setReasonSearch(e.target.value)}
            />
          </div>
          <div className="vh-filters__field">
            <label className="vh-filters__label">From date</label>
            <input
              className="lf-input"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="vh-filters__field">
            <label className="vh-filters__label">To date</label>
            <input
              className="lf-input"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="vh-filters__field">
            <label className="vh-filters__label">Created by</label>
            <input
              className="lf-input"
              type="text"
              placeholder="User ID or name…"
              value={createdBy}
              onChange={(e) => setCreatedBy(e.target.value)}
            />
          </div>
          {(reasonSearch || fromDate || toDate || createdBy) && (
            <button
              type="button"
              className="lf-btn lf-btn--ghost lf-btn--sm vh-filters__clear"
              onClick={() => {
                setReasonSearch('');
                setFromDate('');
                setToDate('');
                setCreatedBy('');
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      <div className="vh-grid">
        <section className="lf-panel">
          <div className="lf-panel__head">
            <div>
              <h2 className="lf-panel__title">All Versions</h2>
              <p className="lf-panel__sub">
                Every published version is immutable and retrievable by{' '}
                 <code>version_number</code>.
              </p>
            </div>
            <span className="lf-panel__count">{versions.length}</span>
          </div>
          {!hideLookupBar && (
            <VersionLookupBar
              versions={versions}
              selectedId={selected?.version_id ?? null}
              onJump={(v) => setSelectedId(v.version_id)}
            />
          )}
          <VersionTimeline
            versions={versions}
            selectedId={selectedId}
            onSelect={(v) => setSelectedId(v.version_id)}
          />
        </section>

        {compareMode ? (
          renderComparePane ? (
            renderComparePane({
              versions,
              versionA: versionDetail ?? selected,
              versionB: compareDetail,
              compareId,
              onSelectCompare: (v: LifecycleTemplateVersion) => setCompareId(v.version_id),
              loadingA: detailLoading,
              loadingB: compareLoading,
            })
          ) : (
            <VersionComparePane
              versions={versions}
              versionA={versionDetail ?? selected}
              versionB={compareDetail}
              compareId={compareId}
              onSelectCompare={(v: LifecycleTemplateVersion) => setCompareId(v.version_id)}
              loadingA={detailLoading}
              loadingB={compareLoading}
            />
          )
        ) : (
          renderDetailPane ? (
            renderDetailPane({
              version: versionDetail ?? selected,
              previous: prev,
              loading: detailLoading,
              onCopyId: copyId,
              onRestore: (v) => setRestoreTarget(v),
            })
          ) : (
            <VersionDetailPane
              version={versionDetail ?? selected}
              previous={prev}
              loading={detailLoading}
              onCopyId={copyId}
              onRestore={(v) => setRestoreTarget(v)}
            />
          )
        )}
      </div>

      {/* {restoreTarget && (
        <RestoreVersionDialog
          version={restoreTarget}
          currentVersionNumber={template.currentVersionNumber}
          onCancel={() => setRestoreTarget(null)}
          onConfirm={confirmRestore}
        />
      )} */}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`vh-toast vh-toast--${toast.kind}`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
