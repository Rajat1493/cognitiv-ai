// =============================================================================
// LifecycleTemplateEditor — top-level component. Composes all panels, dialogs,
// and modals. Story #1B + #1D + #1E.
// =============================================================================
import React, { useEffect, useState } from 'react';
import EditorHeader from './components/EditorHeader.jsx';
import ValidationBanner from './components/ValidationBanner.jsx';
import StatesPanel from './components/StatesPanel.jsx';
import PropertiesPanel from './components/PropertiesPanel.jsx';
import TransitionsPanel from './components/TransitionsPanel.jsx';
import PublishDialog from './components/PublishDialog.jsx';
import ArchiveDialog from './components/ArchiveDialog.jsx';
import StateDiagramModal from './components/StateDiagramModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import VersionHistoryPage from './version-history';
import { useDraft } from './hooks/useDraft.js';
import { useValidation } from './hooks/useValidation.js';
import { loadFormTemplates, discardDraft } from './api/lifecycleApi.js';

import './components/Tokens.scss';
import './LifecycleTemplateEditor.scss';

export default function LifecycleTemplateEditor({
  templateId,
  equipmentClass,
  lifecycleTemplateData,
  currentRole = 'TENANT_ADMIN',
  onClose,
}) {
  // Permission gate (Story #1B AC7)
  if (currentRole !== 'TENANT_ADMIN') {
    return (
      <div className="lf-root">
        <div className="lf-access-denied">
          <h1>Access denied</h1>
          <p>The lifecycle template editor is restricted to Tenant Admins. Your role: <code>{currentRole}</code>.</p>
          <button className="lf-btn lf-btn--secondary" onClick={onClose}>Back</button>
        </div>
      </div>
    );
  }

  const draft = useDraft(templateId, lifecycleTemplateData);
  const validation = useValidation(draft.payload);

  const [formTemplates, setFormTemplates] = useState([]);
  useEffect(() => { loadFormTemplates().then(setFormTemplates); }, []);

  // Modal state
  const [publishOpen, setPublishOpen]       = useState(false);
  const [archiveOpen, setArchiveOpen]       = useState(false);
  const [discardOpen, setDiscardOpen]       = useState(false);
  const [diagramOpen, setDiagramOpen]       = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [focus, setFocus] = useState({ panel: null, target: null });

  // Convenience setters that mark dirty.
  const setStates      = (states)      => draft.setPayload((p) => ({ ...p, states }));
  const setProperties  = (properties)  => draft.setPayload((p) => ({ ...p, properties }));
  const setTransitions = (transitions) => draft.setPayload((p) => ({ ...p, transitions }));

  const onJump = (panel, target) => {
    setFocus({ panel, target });
    // Scroll into view.
    const el = document.querySelector(
      panel === 'states'      ? `[data-state-code="${target}"]`
    : panel === 'properties'  ? `[data-property-code="${target}"]`
    : panel === 'transitions' ? `[data-transition-name="${target}"]`
    : null
    );
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // Clear after a moment so the highlight fades.
    setTimeout(() => setFocus({ panel: null, target: null }), 2400);
  };

  const onCreateState = (code) => {
    setStates([...(draft.payload.states || []), {
      state_code: code,
      display_name: code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      is_initial: (draft.payload.states || []).length === 0,
    }]);
    pushToast(`Created state "${code}"`);
  };

  const pushToast = (msg, tone = 'info') => {
    setToast({ id: Date.now(), msg, tone });
    setTimeout(() => setToast(null), 3200);
  };

  // --- Header actions ---
  const onSave = async () => {
    try {
      await draft.save();
      if (draft.validationErrors.length > 0) return; // validation blocked the save
      pushToast('Draft saved.', 'success');
    } catch (e) { /* draft hook surfaces stale-conflict and error */ }
  };
  const onPublishOpen = () => setPublishOpen(true);
  const onPublishSubmit = async ({ reasonForChange, eSignatureToken }) => {
    const result = await draft.publish({ reasonForChange, eSignatureToken });
    setPublishOpen(false);
    pushToast(`Published version ${result.versionNumber}`, 'success');
  };

  const onDiscardOpen = () => setDiscardOpen(true);
  const onDiscardConfirm = async () => {
    await discardDraft(templateId);
    setDiscardOpen(false);
    onClose?.();
  };

  const onArchiveToggle = () => setArchiveOpen(true);
  const onArchiveSubmit = async ({ reasonForChange, eSignatureToken }) => {
    const isArchive = draft.template?.isActive !== false;
    if (isArchive) {
      await draft.archive({ reasonForChange, eSignatureToken });
      pushToast('Template archived.', 'info');
    } else {
      await draft.reactivate({ reasonForChange, eSignatureToken });
      pushToast('Template reactivated.', 'success');
    }
    setArchiveOpen(false);
  };

  const onCloseClick = () => {
    if (draft.dirty) setCloseConfirmOpen(true);
    else onClose?.();
  };

  if (draft.loading) {
    return <div className="lf-root"><div className="lf-loading">Loading lifecycle template…</div></div>;
  }
  if (draft.error) {
    return <div className="lf-root"><div className="lf-loading">Failed to load: {String(draft.error.message || draft.error)}</div></div>;
  }

  if (versionHistoryOpen) {
    return (
      <VersionHistoryPage
        templateId={templateId}
        equipmentClassName={equipmentClass?.name || equipmentClass}
        onClose={() => setVersionHistoryOpen(false)}
        onRestoredAsDraft={() => {
          setVersionHistoryOpen(false);
          pushToast('Version restored as draft — you can now edit.', 'success');
        }}
      />
    );
  }

  return (
    <div className="lf-root">
      <EditorHeader
        equipmentClass={equipmentClass}
        template={draft.template}
        baseVersion={draft.baseVersion}
        dirty={draft.dirty}
        saving={draft.saving}
        lastSavedAt={draft.lastSavedAt}
        errorCount={validation.errorCount}
        warningCount={validation.warningCount}
        onSave={onSave}
        onPublish={onPublishOpen}
        onDiscard={onDiscardOpen}
        onArchiveToggle={onArchiveToggle}
        onClose={onCloseClick}
        onOpenDiagram={() => setDiagramOpen(true)}
        onOpenVersionHistory={() => setVersionHistoryOpen(true)}
      />

      {/* <ValidationBanner warnings={validation.warnings} onJump={onJump} /> */}

      {draft.validationErrors.length > 0 && (
        <div className="lf-validation-errors" role="alert">
          <strong>Please fix the following errors before saving:</strong>
          <ul>
            {draft.validationErrors.map((err, i) => (
              <li key={i}>{err.message}</li>
            ))}
          </ul>
        </div>
      )}

      <main className="lf-grid">
        <StatesPanel
          states={draft.payload.states || []}
          transitions={draft.payload.transitions || []}
          onChange={setStates}
          focusTarget={focus.panel === 'states' ? focus.target : null}
          onJumpTransition={(name) => onJump('transitions', name)}
        />
        <PropertiesPanel
          properties={draft.payload.properties || []}
          transitions={draft.payload.transitions || []}
          onChange={setProperties}
          focusTarget={focus.panel === 'properties' ? focus.target : null}
          onJumpTransition={(name) => onJump('transitions', name)}
        />
        <TransitionsPanel
          transitions={draft.payload.transitions || []}
          states={draft.payload.states || []}
          properties={draft.payload.properties || []}
          formTemplates={formTemplates}
          onChange={setTransitions}
          onCreateState={onCreateState}
          focusTarget={focus.panel === 'transitions' ? focus.target : null}
        />
      </main>

      {/* Dialogs / modals */}
      <PublishDialog
        open={publishOpen}
        hasErrors={validation.errorCount > 0}
        errorCount={validation.errorCount}
        onCancel={() => setPublishOpen(false)}
        onPublish={onPublishSubmit}
      />

      <ArchiveDialog
        open={archiveOpen}
        mode={draft.template?.isActive === false ? 'reactivate' : 'archive'}
        equipmentClass={equipmentClass}
        currentVersionNumber={draft.template?.currentVersionNumber}
        onCancel={() => setArchiveOpen(false)}
        onSubmit={onArchiveSubmit}
      />

      <ConfirmDialog
        open={discardOpen}
        title="Discard your changes?"
        body="All unsaved edits in this draft will be lost. This cannot be undone — but the published version is preserved."
        confirmLabel="Discard draft"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={onDiscardConfirm}
        onCancel={() => setDiscardOpen(false)}
      />

      <ConfirmDialog
        open={closeConfirmOpen}
        title="You have unsaved changes"
        body="Close anyway? Your draft will not be saved."
        confirmLabel="Close without saving"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => { setCloseConfirmOpen(false); onClose?.(); }}
        onCancel={() => setCloseConfirmOpen(false)}
      />

      <ConfirmDialog
        open={!!draft.staleConflict}
        title={`A newer version (v${draft.staleConflict?.latestVersionNumber}) was published`}
        body="Another admin published a new version while you were editing. Your draft is based on the previous version. Discard your changes and start fresh from the new version, or keep editing locally and copy-paste your changes elsewhere — we will not silently overwrite."
        confirmLabel="Discard & reload"
        // cancelLabel="Keep editing locally"
        tone="danger"
        onConfirm={async () => { await draft.discard(); draft.dismissStaleConflict(); pushToast('Reloaded from latest version.', 'info'); }}
        onCancel={draft.dismissStaleConflict}
      />

      <StateDiagramModal
        open={diagramOpen}
        payload={draft.payload}
        onClose={() => setDiagramOpen(false)}
      />

      {toast && (
        <div className={`lf-toast lf-toast--${toast.tone}`} role="status">{toast.msg}</div>
      )}
    </div>
  );
}
