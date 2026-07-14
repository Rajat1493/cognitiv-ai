// =============================================================================
// lifecycleApi — API client for lifecycle template editor.
// Calls real endpoints; falls back to in-memory mock for some operations.
// =============================================================================

const LATENCY = 250;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// In-memory store for operations not yet backed by real endpoints.
const store = {
  template: {
    id: 'tmpl_bioreactor',
    isActive: true,
    currentVersionNumber: 2,
    lastModifiedAt: '2026-04-22T10:30:00Z',
    lastModifiedBy: 'Alex Rivera',
  },
  draft: null,
  draftBaseVersion: null,
};

const clone = (x) => JSON.parse(JSON.stringify(x));

// Dedup in-flight requests so Strict-Mode double-mount doesn't fire two POSTs.
const inflight = new Map();

export async function getTemplate(templateId) {
  const res = await fetch(`/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    // No published version yet — return minimal template info
    return {
      template: { ...clone(store.template), id: templateId, isActive: true, currentVersionNumber: null },
      publishedVersion: null,
    };
  }
  const data = await res.json();
  const template = {
    id: templateId,
    isActive: true,
    currentVersionNumber: data.version,
    lastModifiedAt: data.publishedAt,
    lastModifiedBy: data.publishedBy,
  };
  store.template = clone(template);
  return {
    template,
    publishedVersion: data.payload ? { versionNumber: data.version, payload: data.payload } : null,
  };
}

export function createOrGetDraft(templateId) {
  const key = `draft:${templateId}`;
  if (inflight.has(key)) return inflight.get(key);

  const promise = _createOrGetDraft(templateId).finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

async function _createOrGetDraft(templateId) {
  // Call POST /equipment-classes/{classId}/lifecycle-template/draft
  const res = await fetch(`/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template/draft`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to create/get draft: ${res.status}`);
  }
  const data = await res.json();
  // Map camelCase response to the shape useDraft expects (snake_case payload)
  const p = data.payload || {};
  const payload = {
    states: (p.states || []).map((s) => ({
      state_code: s.stateCode,
      display_name: s.displayName,
      is_initial: s.isInitial,
      is_terminal: s.isTerminal || false,
      description: s.description || '',
    })),
    properties: (p.properties || []).map((p) => ({
      property_code: p.propertyCode,
      display_name: p.displayName,
      description: p.description,
      data_type: p.dataType,
      is_required: p.isRequired,
      operator_editable: p.isOperatorEditable,
      default_value: p.defaultValue || null,
      validation_rules: Object.keys(p.validationRules || {}).length > 0 ? p.validationRules : null,
    })),
    transitions: (p.transitions || []).map((t) => ({
      name: t.name,
      display_name: t.displayName || '',
      from_states: t.fromStates,
      to_state: t.toState,
      allowed_when_on_hold: t.allowedWhenOnHold || false,
      expiry: t.expiry?.isEnabled ? {
        enabled: true,
        duration_source: t.expiry.durationSource,
        duration_value: t.expiry.durationValue ?? null,
        duration_unit: t.expiry.durationUnit || 'minutes',
        property_code: t.expiry.propertyCode || null,
        expires_to: t.expiry.expiresTo,
      } : null,
      inputs_at_execution: (t.inputsAtExecution || []).map((i) => ({
        name: i.name,
        display_name: i.displayName || '',
        data_type: i.dataType,
        required: i.isRequired,
        allowed_values: i.allowedValues || null,
      })),
      launches_forms_on_execution: (t.launchesFormsOnExecution || []).map((f) => ({
        form_template_id: f.formTemplateId,
        timing: f.timing,
        required: f.isRequired,
      })),
    })),
  };
  store.draft = clone(payload);
  store.draftBaseVersion = data.basedOnVersion;
  store.template.currentVersionNumber = data.basedOnVersion;
  return {
    payload,
    baseVersionNumber: data.basedOnVersion,
    lastSavedAt: data.lastSavedAt,
  };
}

export async function saveDraft(templateId, payload) {
  // Convert snake_case payload to camelCase for the API
  const camelPayload = {
    states: (payload.states || []).map((s) => ({
      stateCode: s.state_code,
      displayName: s.display_name,
      description: s.description || '',
      isInitial: s.is_initial,
      isTerminal: s.is_terminal || false,
    })),
    properties: (payload.properties || []).map((p) => {
      const prop = {
        propertyCode: p.property_code,
        displayName: p.display_name,
        dataType: p.data_type,
        isOperatorEditable: p.operator_editable,
        isRequired: p.is_required,
      };
      if (p.description) prop.description = p.description;
      if (p.default_value != null) prop.defaultValue = String(p.default_value);
      if (p.validation_rules && Object.values(p.validation_rules).some((v) => v != null && v !== '' && !(Array.isArray(v) && v.length === 0))) {
        prop.validationRules = p.validation_rules;
      }
      return prop;
    }),
    transitions: (payload.transitions || []).map((t) => ({
      name: t.name,
      displayName: t.display_name || '',
      fromStates: t.from_states,
      toState: t.to_state,
      allowedWhenOnHold: t.allowed_when_on_hold || false,
      expiry: t.expiry?.enabled ? {
        isEnabled: true,
        durationSource: t.expiry.duration_source || '',
        durationValue: t.expiry.duration_value ?? null,
        durationUnit: t.expiry.duration_unit || 'minutes',
        propertyCode: t.expiry.property_code || '',
        expiresTo: t.expiry.expires_to || '',
      } : { isEnabled: false },
      inputsAtExecution: (t.inputs_at_execution || []).map((i) => ({
        name: i.name,
        displayName: i.display_name || '',
        dataType: i.data_type,
        isRequired: !!i.required,
        allowedValues: i.allowed_values || null,
      })),
      launchesFormsOnExecution: (t.launches_forms_on_execution || []).map((f) => ({
        formTemplateId: f.form_template_id,
        timing: f.timing,
        isRequired: !!f.required,
      })),
    })),
  };

  const res = await fetch(`/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template/draft`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload: camelPayload }),
  });
  if (!res.ok) {
    if (res.status === 409) {
      const body = await res.json().catch(() => ({}));
      const err = new Error(body.detail || 'Draft is stale');
      err.code = 'STALE_DRAFT';
      const latestField = (body.errors || []).find((e) => e.field === 'latestVersion');
      err.latestVersionNumber = latestField?.message || null;
      throw err;
    }
    throw new Error(`Failed to save draft: ${res.status}`);
  }
  const data = await res.json();
  store.draft = clone(payload);
  return { lastSavedAt: data.lastSavedAt || new Date().toISOString() };
}

export async function discardDraft(templateId) {
  const res = await fetch(`/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template/draft`, {
    method: 'DELETE',
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Failed to discard draft: ${res.status}`);
  }
  store.draft = null;
  store.draftBaseVersion = null;
}

export async function publish(templateId, { reasonForChange }) {
  const res = await fetch(`/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reasonForChange,
      eSignatureId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    }),
  });
  if (!res.ok) {
    if (res.status === 409) {
      const body = await res.json().catch(() => ({}));
      const err = new Error(body.detail || 'Draft is stale');
      err.code = 'STALE_DRAFT';
      const latestField = (body.errors || []).find((e) => e.field === 'latestVersion');
      err.latestVersionNumber = latestField?.message || null;
      throw err;
    }
    throw new Error(`Failed to publish: ${res.status}`);
  }
  const data = await res.json();
  store.template.currentVersionNumber = data.versionNumber ?? store.template.currentVersionNumber + 1;
  store.template.lastModifiedAt = new Date().toISOString();
  store.draft = null;
  store.draftBaseVersion = null;
  return {
    versionNumber: data.versionNumber ?? store.template.currentVersionNumber,
    publishedAt: data.publishedAt ?? store.template.lastModifiedAt,
  };
}

export async function archive(templateId, { reasonForChange }) {
  const res = await fetch(`/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template/archive`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reasonForChange,
      eSignatureId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to archive: ${res.status}`);
  }
  const data = await res.json();
  store.template.isActive = false;
  return { isActive: data.isActive ?? false };
}

export async function reactivate(templateId, { reasonForChange }) {
  const res = await fetch(`/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template/reactivate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reasonForChange,
      eSignatureId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to reactivate: ${res.status}`);
  }
  const data = await res.json();
  store.template.isActive = true;
  return { isActive: data.isActive ?? true };
}

export async function getVersionsList(templateId, { page = 1, size = 20 } = {}) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  const res = await fetch(
    `/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template/versions?${params}`,
    { method: 'GET', headers: { 'Content-Type': 'application/json' } },
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch versions: ${res.status}`);
  }
  return res.json();
}

export async function getVersionDetail(templateId, versionId) {
  const res = await fetch(
    `/api/equipment/equipment-classes/${encodeURIComponent(templateId)}/lifecycle-template/versions/${encodeURIComponent(versionId)}`,
    { method: 'GET', headers: { 'Content-Type': 'application/json' } },
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch version: ${res.status}`);
  }
  return res.json();
}

export async function loadFormTemplates() {
  await sleep(LATENCY);
  return [
    { id: 'form_clean_log',      name: 'Cleaning log' },
    { id: 'form_pre_run_check',  name: 'Pre-run safety checklist' },
    { id: 'form_fault_report',   name: 'Fault report' },
  ];
}

// Exposed so the demo can simulate a stale-draft race condition.
export function _DEMO_simulateExternalPublish() {
  store.template.currentVersionNumber += 1;
  store.template.lastModifiedAt = new Date().toISOString();
}
