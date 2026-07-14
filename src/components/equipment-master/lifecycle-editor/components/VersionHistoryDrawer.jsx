// =============================================================================
// VersionHistoryDrawer — slide-out panel showing all published versions.
// User can select any historical version to view its payload read-only.
// =============================================================================
import React, { useEffect, useState, useCallback } from 'react';
import { getVersionsList, getVersionDetail } from '../api/lifecycleApi.js';
import './VersionHistoryDrawer.scss';

export default function VersionHistoryDrawer({
  open,
  templateId,
  currentVersionNumber,
  onSelectVersion,
  onClose,
}) {
  const [versions, setVersions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingVersionId, setLoadingVersionId] = useState(null);
  const [error, setError] = useState(null);

  const fetchVersions = useCallback(async (p) => {
    if (!templateId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getVersionsList(templateId, { page: p, size: 20 });
      setVersions(data.content || []);
      setTotalPages(data.totalPages || 1);
      setPage(data.page || p);
    } catch (err) {
      setError(err.message || 'Failed to load versions.');
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    if (open) fetchVersions(1);
  }, [open, fetchVersions]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleSelect = async (version) => {
    setLoadingVersionId(version.id);
    try {
      const detail = await getVersionDetail(templateId, version.id);
      onSelectVersion?.(detail);
    } catch (err) {
      setError(err.message || 'Failed to load version detail.');
    } finally {
      setLoadingVersionId(null);
    }
  };

  if (!open) return null;

  return (
    <div className="lf-version-backdrop" onClick={onClose}>
      <aside
        className="lf-version-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Version history"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="lf-version-drawer__header">
          <h2 className="lf-version-drawer__title">Version History</h2>
          <button
            className="lf-btn-reset lf-version-drawer__close"
            onClick={onClose}
            aria-label="Close version history"
          >
            ✕
          </button>
        </header>

        {error && (
          <div className="lf-version-drawer__error" role="alert">
            {error}
          </div>
        )}

        {loading && versions.length === 0 && (
          <div className="lf-version-drawer__loading">Loading versions…</div>
        )}

        {!loading && versions.length === 0 && !error && (
          <div className="lf-version-drawer__empty">No published versions yet.</div>
        )}

        <ul className="lf-version-drawer__list">
          {versions.map((v) => {
            const isCurrent = v.version === currentVersionNumber;
            const isLoading = loadingVersionId === v.id;
            return (
              <li key={v.id} className="lf-version-drawer__item">
                <button
                  className={`lf-version-drawer__card ${isCurrent ? 'lf-version-drawer__card--current' : ''}`}
                  onClick={() => handleSelect(v)}
                  disabled={isLoading}
                  type="button"
                >
                  <div className="lf-version-drawer__card-top">
                    <span className="lf-version-drawer__version-badge">
                      v{v.version}
                    </span>
                    {isCurrent && (
                      <span className="lf-version-drawer__current-tag">Current</span>
                    )}
                    {isLoading && (
                      <span className="lf-version-drawer__spinner">Loading…</span>
                    )}
                  </div>
                  <div className="lf-version-drawer__card-meta">
                    <span>{new Date(v.publishedAt).toLocaleString()}</span>
                  </div>
                  {v.reasonForChange && (
                    <p className="lf-version-drawer__reason">{v.reasonForChange}</p>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {totalPages > 1 && (
          <div className="lf-version-drawer__pagination">
            <button
              className="lf-btn lf-btn--ghost"
              disabled={page <= 1 || loading}
              onClick={() => fetchVersions(page - 1)}
              type="button"
            >
              ← Prev
            </button>
            <span className="lf-version-drawer__page-info">
              Page {page} of {totalPages}
            </span>
            <button
              className="lf-btn lf-btn--ghost"
              disabled={page >= totalPages || loading}
              onClick={() => fetchVersions(page + 1)}
              type="button"
            >
              Next →
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
