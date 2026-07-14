// =============================================================================
// EditorHeader — top bar of the editor: class name + version chip + buttons.
// Story #1B AC1 (header), AC8 stale-conflict surfaces here too.
// =============================================================================
// In your repo:  import styles from './EditorHeader.scss';
// In the demo:   class names use :global(.lf-…) so the SCSS works as plain CSS.

import React from 'react';
import './EditorHeader.scss';

export default function EditorHeader({
  equipmentClass,
  template,
  baseVersion,
  dirty,
  saving,
  lastSavedAt,
  errorCount,
  warningCount,
  onSave,
  onPublish,
  onDiscard,
  onArchiveToggle,
  onClose,
  onOpenDiagram,
  onOpenVersionHistory,
}) {
  const versionLabel = template?.currentVersionNumber
    ? `v${template.currentVersionNumber}`
    : 'Not yet published';

  const baseLabel = baseVersion != null
    ? `Based on v${String(baseVersion).includes('.') ? baseVersion : baseVersion + '.0'}`
    : null;

  const isArchived = template && template.isActive === false;
  const isActive = template && template.isActive !== false;

  const publishedAt = template?.lastModifiedAt
    ? new Date(template.lastModifiedAt).toLocaleString()
    : null;

  return (
    <header className="lf-header">
      <div className="lf-header__left">
        <button className="lf-header__close lf-btn-reset" onClick={onClose} aria-label="Close editor">←</button>
        <div className="lf-header__titles">
          <nav className="lf-header__breadcrumb">
            <span>Equipment Manager</span>
            <span className="lf-header__breadcrumb-sep">›</span>
            <span>Equipment Classes</span>
            <span className="lf-header__breadcrumb-sep">›</span>
            <span>{equipmentClass || 'Lifecycle Template'}</span>
          </nav>
          <h1 className="lf-header__title">
            {template?.name || 'Lifecycle Template'}
            {equipmentClass?.name && (
              <span className="lf-header__title-for">for {equipmentClass.name}</span>
            )}
            {isActive && <span className="lf-header__active-pill">Active</span>}
            {isArchived && <span className="lf-header__archived-pill">Archived</span>}
          </h1>
          <span className="lf-header__version-meta">
            {versionLabel}{template?.currentVersionNumber && !dirty ? ' published' : ''}
            {baseLabel && ` · ${baseLabel}`}
            {publishedAt && ` · ${publishedAt}`}
          </span>
          {dirty && !saving && <span className="lf-header__unsaved">● Unsaved changes</span>}
          {saving && <span className="lf-header__saving">Saving…</span>}
        </div>
      </div>

      <div className="lf-header__right">
        <button className="lf-btn lf-btn--ghost" onClick={onOpenVersionHistory} type="button">
          <span className="lf-btn__icon" aria-hidden>⏱</span>
          History
        </button>
        <button className="lf-btn lf-btn--ghost" onClick={onOpenDiagram} type="button">
          <span className="lf-btn__icon" aria-hidden>※</span>
          Diagram
        </button>
        <button
          className={`lf-btn ${isArchived ? 'lf-btn--success' : 'lf-btn--danger-ghost'}`}
          onClick={onArchiveToggle}
          type="button"
        >
          {isArchived ? 'Reactivate' : 'Archive…'}
        </button>
        <button className="lf-btn lf-btn--ghost" onClick={onDiscard} type="button">
          Discard
        </button>
        <button className="lf-btn lf-btn--secondary" onClick={onSave} type="button" disabled={!dirty || saving}>
          Save draft
        </button>
        <button
          className="lf-btn lf-btn--primary"
          onClick={onPublish}
          type="button"
          disabled={saving || isArchived}
          title={isArchived ? 'Reactivate the template before publishing.' : undefined}
        >
          Publish
          {/* {(errorCount > 0 || warningCount > 0) && (
            <span className="lf-btn__badge" title={`${errorCount} blocking, ${warningCount} advisory`}>
              {errorCount + warningCount}
            </span>
          )} */}
        </button>
      </div>
    </header>
  );
}
