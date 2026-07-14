'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { Modal } from '@carbon/react';
import { ArrowLeft, Save, Publish, TrashCan, WarningAltFilled } from '@carbon/react/icons';
import { FormTextarea } from './FormFields';
import type {
  LifecycleTemplatePayload,
  LifecycleTemplateDraft,
  ValidationWarning,
} from '@/types/lifecycle';
import { createEmptyPayload } from '@/types/lifecycle';
import {
  createLifecycleTemplate,
  createOrGetDraft,
  saveDraft,
  discardDraft,
  publishDraft,
  archiveTemplate,
  reactivateTemplate,
  useLifecycleTemplate,
} from '@/lib/equipment/lifecycle-api';
import { validatePayload } from '@/lib/equipment/lifecycle-validation';
import StatesEditor from './StatesEditor';
import PropertiesEditor from './PropertiesEditor';
import TransitionsEditor from './TransitionsEditor';
import EquipmentButton from './EquipmentButton';
import EquipmentToast, { type ToastMessage } from './EquipmentToast';
import StateDiagramModal from './StateDiagramModal';
import styles from './LifecycleEditor.module.scss';

interface LifecycleEditorProps {
  equipmentClassId: string;
  equipmentClassName: string;
  onClose: () => void;
}

export default function LifecycleEditor({ equipmentClassId, equipmentClassName, onClose }: LifecycleEditorProps) {
  const { data: templateData, mutate: mutateTemplate } = useLifecycleTemplate(equipmentClassId);

  const [draft, setDraft] = useState<LifecycleTemplateDraft | null>(null);
  const [payload, setPayload] = useState<LifecycleTemplatePayload>(createEmptyPayload());
  const [isDirty, setIsDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishReason, setPublishReason] = useState('');
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [archiveReason, setArchiveReason] = useState('');
  const [reactivateConfirmOpen, setReactivateConfirmOpen] = useState(false);
  const [reactivateReason, setReactivateReason] = useState('');
  const [diagramOpen, setDiagramOpen] = useState(false);

  const lastSavedPayload = useRef<string>('');

  const warnings = useMemo(() => validatePayload(payload), [payload]);

  const toast = useCallback((kind: ToastMessage['kind'], title: string, subtitle?: string) => {
    setToasts((prev) => [...prev, { id: Date.now().toString(), kind, title, subtitle }]);
  }, []);

  // ── Init: ensure template exists, create-or-get draft ──────────────────
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        let templateId: string;

        if (templateData) {
          templateId = templateData.id;
        } else {
          // Create template if it doesn't exist (404 from hook)
          const created = await createLifecycleTemplate(equipmentClassId);
          templateId = created.id;
          mutateTemplate();
        }

        const d = await createOrGetDraft(templateId);
        if (!cancelled) {
          setDraft(d);
          setPayload(d.payload);
          lastSavedPayload.current = JSON.stringify(d.payload);
          setLoading(false);
        }
      } catch {
        // If template already exists but hook hasn't loaded yet, retry after hook loads
        if (!cancelled) setLoading(false);
      }
    }
    if (templateData !== undefined) {
      init();
    }
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [equipmentClassId, templateData?.id]);

  // ── Track dirty state ──────────────────────────────────────────────────
  useEffect(() => {
    setIsDirty(JSON.stringify(payload) !== lastSavedPayload.current);
  }, [payload]);

  // ── Navigation guard ───────────────────────────────────────────────────
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty) {
        e.preventDefault();
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // ── Save draft ─────────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const updated = await saveDraft(draft.template_id, payload);
      setDraft(updated);
      lastSavedPayload.current = JSON.stringify(payload);
      setIsDirty(false);
      toast('success', 'Draft Saved');
    } catch {
      toast('error', 'Save Failed', 'Something went wrong while saving the draft.');
    } finally {
      setSaving(false);
    }
  }, [draft, payload, toast]);

  // ── Discard draft ──────────────────────────────────────────────────────
  const handleDiscard = useCallback(async () => {
    if (!draft) return;
    try {
      await discardDraft(draft.template_id);
      // Reload from published or empty
      const d = await createOrGetDraft(draft.template_id);
      setDraft(d);
      setPayload(d.payload);
      lastSavedPayload.current = JSON.stringify(d.payload);
      setIsDirty(false);
      setDiscardConfirmOpen(false);
      toast('info', 'Draft Discarded');
    } catch {
      toast('error', 'Discard Failed');
    }
  }, [draft, toast]);

  // ── Publish ────────────────────────────────────────────────────────────
  const handlePublish = useCallback(async () => {
    if (!draft || !publishReason.trim()) return;
    setPublishing(true);
    try {
      // Save first if dirty
      if (isDirty) {
        await saveDraft(draft.template_id, payload);
      }
      const version = await publishDraft(draft.template_id, {
        reason_for_change: publishReason.trim(),
        e_signature_id: crypto.randomUUID(), // Dummy e-sig for dev
      });
      setPublishOpen(false);
      setPublishReason('');
      toast('success', `Published Version ${version.version_number}`);
      mutateTemplate();
      // Reload draft
      const d = await createOrGetDraft(draft.template_id);
      setDraft(d);
      setPayload(d.payload);
      lastSavedPayload.current = JSON.stringify(d.payload);
      setIsDirty(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Publish failed.';
      toast('error', 'Publish Failed', message);
    } finally {
      setPublishing(false);
    }
  }, [draft, publishReason, isDirty, payload, toast, mutateTemplate]);

  // ── Archive ────────────────────────────────────────────────────────────
  const handleArchive = useCallback(async () => {
    if (!templateData || !archiveReason.trim()) return;
    try {
      await archiveTemplate(templateData.id, {
        reason_for_change: archiveReason.trim(),
        e_signature_id: crypto.randomUUID(),
      });
      setArchiveConfirmOpen(false);
      setArchiveReason('');
      toast('success', 'Template Archived');
      mutateTemplate();
    } catch {
      toast('error', 'Archive Failed');
    }
  }, [templateData, archiveReason, toast, mutateTemplate]);

  // ── Reactivate ─────────────────────────────────────────────────────────
  const handleReactivate = useCallback(async () => {
    if (!templateData || !reactivateReason.trim()) return;
    try {
      await reactivateTemplate(templateData.id, {
        reason_for_change: reactivateReason.trim(),
        e_signature_id: crypto.randomUUID(),
      });
      setReactivateConfirmOpen(false);
      setReactivateReason('');
      toast('success', 'Template Reactivated');
      mutateTemplate();
    } catch {
      toast('error', 'Reactivate Failed');
    }
  }, [templateData, reactivateReason, toast, mutateTemplate]);

  // ── Handle close with unsaved-changes check ────────────────────────────
  const handleClose = useCallback(() => {
    if (isDirty) {
      const confirmed = window.confirm('You have unsaved changes that will be lost if you leave this page.');
      if (!confirmed) return;
    }
    onClose();
  }, [isDirty, onClose]);

  const publishedVersion = templateData?.current_version;
  const isArchived = templateData?.is_active === false;

  if (loading) {
    return (
      <div className={styles.editorLayout}>
        <div className={styles.headerCard}>
          <span className={styles.headerTitle}>Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.editorLayout}>
      <EquipmentToast toasts={toasts} onClose={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className={styles.headerCard}>
        <div className={styles.headerLeft}>
          <button type="button" onClick={handleClose} style={{ all: 'unset', cursor: 'pointer', display: 'flex', color: 'var(--color-text-primary)' }}>
            <ArrowLeft size={20} />
          </button>
          <h2 className={styles.headerTitle}>Lifecycle Template: {equipmentClassName}</h2>
          <div className={styles.headerMeta}>
            {publishedVersion && (
              <span className={styles.versionTag}>v{publishedVersion.version_number}</span>
            )}
            {!publishedVersion && <span>Not yet published</span>}
            {isArchived && <span className={styles.archivedTag}>Archived</span>}
            {isDirty && <span className={styles.unsavedBadge}>Unsaved changes</span>}
            {draft && !isDirty && (
              <span>Last saved {new Date(draft.last_saved_at).toLocaleTimeString()}</span>
            )}
          </div>
        </div>
        <div className={styles.headerActions}>
          <EquipmentButton label="Visualize" onClick={() => setDiagramOpen(true)} />
          <EquipmentButton
            label={saving ? 'Saving...' : 'Save Draft'}
            icon={Save}
            onClick={handleSave}
            disabled={!isDirty || saving}
          />
          <EquipmentButton label="Discard" icon={TrashCan} onClick={() => setDiscardConfirmOpen(true)} />
          <EquipmentButton
            label="Publish"
            icon={Publish}
            onClick={() => {
              if (warnings.length > 0) {
                const proceed = window.confirm(`There are ${warnings.length} validation warning(s) that may block publish. Review them first, or continue to attempt publish.`);
                if (!proceed) return;
              }
              setPublishOpen(true);
            }}
          />
          {templateData?.is_active && publishedVersion && (
            <EquipmentButton label="Archive" onClick={() => setArchiveConfirmOpen(true)} />
          )}
          {isArchived && (
            <EquipmentButton label="Reactivate" onClick={() => setReactivateConfirmOpen(true)} />
          )}
        </div>
      </div>

      {/* ── Warning banner (AC5) ───────────────────────────────────────── */}
      {warnings.length > 0 && (
        <div className={styles.warningBanner}>
          <div className={styles.warningHeader}>
            <WarningAltFilled size={16} />
            {warnings.length} validation warning{warnings.length !== 1 ? 's' : ''}
          </div>
          {warnings.map((w, i) => (
            <div key={i} className={styles.warningRow}>
              <span>{w.message}</span>
              <span className={styles.warningLink}>Go to {w.panel}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Three panels ───────────────────────────────────────────────── */}
      <div className={styles.panelsContainer}>
        <StatesEditor
          states={payload.states}
          transitions={payload.transitions}
          onChange={(states) => setPayload((p) => ({ ...p, states }))}
        />
        <PropertiesEditor
          properties={payload.properties}
          transitions={payload.transitions}
          onChange={(properties) => setPayload((p) => ({ ...p, properties }))}
        />
        <TransitionsEditor
          transitions={payload.transitions}
          states={payload.states}
          properties={payload.properties}
          onChange={(transitions) => setPayload((p) => ({ ...p, transitions }))}
        />
      </div>

      {/* ── Publish dialog (AC6) ───────────────────────────────────────── */}
      <Modal
        open={publishOpen}
        modalHeading="Publish Lifecycle Template"
        primaryButtonText={publishing ? 'Publishing...' : 'Publish'}
        secondaryButtonText="Cancel"
        onRequestClose={() => setPublishOpen(false)}
        onRequestSubmit={handlePublish}
        primaryButtonDisabled={!publishReason.trim() || publishing}
        size="sm"
        className={styles.publishDialog}
      >
        <div className={styles.publishForm}>
          <FormTextarea
            id="publish-reason"
            label="Reason for Change"
            required
            placeholder="Describe what changed and why"
            value={publishReason}
            onChange={(v) => setPublishReason(v)}
            rows={3}
          />
          <p className={styles.helpText}>
            Publishing creates an immutable version record. This action requires a reason and an electronic signature (21 CFR Part 11).
          </p>
        </div>
      </Modal>

      {/* ── Discard confirm ────────────────────────────────────────────── */}
      <Modal
        open={discardConfirmOpen}
        modalHeading="Discard Draft"
        primaryButtonText="Discard"
        secondaryButtonText="Cancel"
        danger
        onRequestClose={() => setDiscardConfirmOpen(false)}
        onRequestSubmit={handleDiscard}
        size="xs"
      >
        <p style={{ fontSize: '0.875rem', color: 'var(--color-text-primary)' }}>
          All unsaved changes will be lost. The draft will be reset to the last published version.
        </p>
      </Modal>

      {/* ── Archive dialog (Story #1D AC1 + AC2) ──────────────────────── */}
      <Modal
        open={archiveConfirmOpen}
        modalHeading="Archive Lifecycle Template"
        primaryButtonText="Archive"
        secondaryButtonText="Cancel"
        danger
        onRequestClose={() => setArchiveConfirmOpen(false)}
        onRequestSubmit={handleArchive}
        primaryButtonDisabled={!archiveReason.trim()}
        size="sm"
      >
        <div className={styles.publishForm}>
          <p style={{ fontSize: '0.875rem', lineHeight: '1.6', color: 'var(--color-text-primary)' }}>
            Archiving this template prevents NEW instances of <strong>{equipmentClassName}</strong> from being created with a lifecycle.
            Existing instances continue to operate under the last published version
            {publishedVersion ? ` (v${publishedVersion.version_number})` : ''} — their states, transitions, and property values are preserved
            and remain functional.
          </p>
          <p style={{ fontSize: '0.8125rem', lineHeight: '1.6', color: 'var(--color-text-secondary)' }}>
            Archival does NOT delete the template, transition existing instances out of their current states, or remove property values.
            To stop existing instances from operating under this template, take them out of service individually.
            To restore template availability for new instances, reactivate the template.
          </p>
          <FormTextarea
            id="archive-reason"
            label="Reason for Change"
            required
            placeholder="Describe why this template is being archived"
            value={archiveReason}
            onChange={(v) => setArchiveReason(v)}
            rows={2}
          />
        </div>
      </Modal>

      {/* ── Reactivate dialog (Story #1D AC4) ─────────────────────────── */}
      <Modal
        open={reactivateConfirmOpen}
        modalHeading="Reactivate Lifecycle Template"
        primaryButtonText="Reactivate"
        secondaryButtonText="Cancel"
        onRequestClose={() => setReactivateConfirmOpen(false)}
        onRequestSubmit={handleReactivate}
        primaryButtonDisabled={!reactivateReason.trim()}
        size="sm"
      >
        <div className={styles.publishForm}>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-primary)' }}>
            Reactivating this template will allow new instances of <strong>{equipmentClassName}</strong> to be created with a lifecycle again.
          </p>
          <FormTextarea
            id="reactivate-reason"
            label="Reason for Change"
            required
            placeholder="Describe why this template is being reactivated"
            value={reactivateReason}
            onChange={(v) => setReactivateReason(v)}
            rows={2}
          />
        </div>
      </Modal>

      {/* ── State diagram modal (Story #1E) ───────────────────────────── */}
      {diagramOpen && (
        <StateDiagramModal
          payload={payload}
          warnings={warnings}
          onClose={() => setDiagramOpen(false)}
        />
      )}
    </div>
  );
}
