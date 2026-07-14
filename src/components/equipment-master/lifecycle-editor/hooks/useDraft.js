// =============================================================================
// useDraft — owns draft payload, dirty flag, save/discard/publish/archive flow.
// All API calls go through api/lifecycleApi.js (swap for real impl).
// =============================================================================
import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api/lifecycleApi.js';

const emptyPayload = () => ({ states: [], properties: [], transitions: [] });

export function useDraft(templateId, lifecycleTemplateData) {
  const [loading, setLoading]         = useState(true);
  const [payload, setPayload]         = useState(emptyPayload());
  const [template, setTemplate]       = useState(null);          // {id,isActive,currentVersionNumber,…}
  const [baseVersion, setBaseVersion] = useState(null);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [dirty, setDirty]             = useState(false);
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [staleConflict, setStaleConflict] = useState(null);      // {latestVersionNumber} when stale

  // Tracks whether the current `payload` came from setPayload-by-user vs hydration.
  const hydratingRef = useRef(false);
  // Initial load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Build template info from already-fetched lifecycle data (no extra API call)
        const templateInfo = lifecycleTemplateData
          ? {
              id: templateId,
              isActive: lifecycleTemplateData.isActive,
              currentVersionNumber: lifecycleTemplateData.version,
              lastModifiedAt: lifecycleTemplateData.publishedAt,
              lastModifiedBy: lifecycleTemplateData.publishedBy,
            }
          : { id: templateId, isActive: true, currentVersionNumber: null, lastModifiedAt: null, lastModifiedBy: null };

        const draft = await api.createOrGetDraft(templateId);
        if (cancelled) return;
        hydratingRef.current = true;
        setTemplate(templateInfo);
        setBaseVersion(draft.baseVersionNumber);
        setLastSavedAt(draft.lastSavedAt);
        setPayload(draft.payload || emptyPayload());
        setDirty(false);
        setLoading(false);
        // settle hydration flag on next tick so the auto-dirty effect doesn't fire
        queueMicrotask(() => { hydratingRef.current = false; });
      } catch (e) {
        if (!cancelled) { setError(e); setLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [templateId]);

  // Wrap setPayload so any user mutation flips dirty (unless we're hydrating).
  const updatePayload = useCallback((updater) => {
    setPayload((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (!hydratingRef.current) setDirty(true);
      return next;
    });
  }, []);

  const save = useCallback(async () => {
    // Validate expiry fields before saving
    const errors = [];
    (payload.transitions || []).forEach((t) => {
      if (t.expiry && t.expiry.enabled) {
        if (t.expiry.duration_source === 'fixed') {
          if (!t.expiry.duration_value) {
            errors.push({ transition: t.name, field: 'duration_value', message: `Transition "${t.name}": Duration value is required when expiry is enabled.` });
          }
        } else if (t.expiry.duration_source === 'from_property') {
          if (!t.expiry.property_code) {
            errors.push({ transition: t.name, field: 'property_code', message: `Transition "${t.name}": Source property is required when expiry is enabled.` });
          }
        }
        if (!t.expiry.expires_to) {
          errors.push({ transition: t.name, field: 'expires_to', message: `Transition "${t.name}": Expires to state is required when expiry is enabled.` });
        }
      }
    });
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }
    setValidationErrors([]);
    setSaving(true); setError(null);
    try {
      const normalizedPayload = {
        states: payload.states || [],
        properties: payload.properties || [],
        transitions: payload.transitions || [],
      };
      const { lastSavedAt } = await api.saveDraft(templateId, normalizedPayload);
      setLastSavedAt(lastSavedAt);
      setDirty(false);
    } catch (e) {
      if (e.code === 'STALE_DRAFT') setStaleConflict({ latestVersionNumber: e.latestVersionNumber });
      else setError(e);
      throw e;
    } finally {
      setSaving(false);
    }
  }, [templateId, payload]);

  const discard = useCallback(async () => {
    await api.discardDraft(templateId);
    const fresh = await api.createOrGetDraft(templateId);
    hydratingRef.current = true;
    setBaseVersion(fresh.baseVersionNumber);
    setLastSavedAt(fresh.lastSavedAt);
    setPayload(fresh.payload || emptyPayload());
    setDirty(false);
    queueMicrotask(() => { hydratingRef.current = false; });
  }, [templateId]);

  const publish = useCallback(async ({ reasonForChange, eSignatureToken }) => {
    let result;
    try {
      result = await api.publish(templateId, { payload, reasonForChange, eSignatureToken });
    } catch (e) {
      if (e.code === 'STALE_DRAFT') setStaleConflict({ latestVersionNumber: e.latestVersionNumber });
      throw e;
    }
    // Reload draft (publish clears the draft server-side). Update template version locally.
    const fresh = await api.createOrGetDraft(templateId);
    hydratingRef.current = true;
    setTemplate((t) => ({
      ...t,
      currentVersionNumber: result.versionNumber,
      lastModifiedAt: result.publishedAt,
    }));
    setBaseVersion(fresh.baseVersionNumber);
    setLastSavedAt(fresh.lastSavedAt);
    setPayload(fresh.payload || emptyPayload());
    setDirty(false);
    queueMicrotask(() => { hydratingRef.current = false; });
    return result;
  }, [templateId, payload]);

  const archive = useCallback(async (args) => {
    const r = await api.archive(templateId, args);
    setTemplate((t) => ({ ...t, isActive: r.isActive }));
    return r;
  }, [templateId]);

  const reactivate = useCallback(async (args) => {
    const r = await api.reactivate(templateId, args);
    setTemplate((t) => ({ ...t, isActive: r.isActive }));
    return r;
  }, [templateId]);

  // beforeunload guard for unsaved changes (AC1)
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  return {
    loading, error,
    template, baseVersion, lastSavedAt,
    payload, setPayload: updatePayload,
    dirty, saving, validationErrors,
    save, discard, publish, archive, reactivate,
    staleConflict, dismissStaleConflict: () => setStaleConflict(null),
  };
}
