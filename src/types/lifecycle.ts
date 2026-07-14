// =============================================================================
// Lifecycle Template Types (Stories #1A–#1E)
// =============================================================================

// ── Payload schema (used in both versions and drafts) ─────────────────────────

export interface LifecycleState {
  state_code: string;
  display_name: string;
  is_initial: boolean;
}

export type PropertyDataType =
  | 'string'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'duration'
  | 'date'
  | 'datetime'
  | 'enum_single';

export interface ValidationRules {
  regex?: string;
  min_length?: number;
  max_length?: number;
  min?: number;
  max?: number;
  precision?: number;
  scale?: number;
  min_minutes?: number;
  max_minutes?: number;
  allowed_values?: string[];
}

export interface LifecycleProperty {
  property_code: string;
  display_name: string;
  description: string | null;
  data_type: PropertyDataType;
  is_required: boolean;
  operator_editable: boolean;
  default_value: unknown | null;
  validation_rules: ValidationRules | null;
}

export type TransitionInputDataType =
  | 'string'
  | 'integer'
  | 'decimal'
  | 'duration'
  | 'date'
  | 'datetime'
  | 'enum_single';

export interface TransitionInput {
  name: string;
  data_type: TransitionInputDataType;
  required: boolean;
}

export type FormTiming = 'pre_commit' | 'post_commit';

export interface TransitionFormLaunch {
  form_template_id: string;
  timing: FormTiming;
  required: boolean;
}

export type ExpiryDurationSource = 'fixed' | 'from_property';

export interface TransitionExpiry {
  enabled: boolean;
  duration_source: ExpiryDurationSource;
  duration_value: number | null;
  duration_unit: 'minutes' | 'hours' | 'days';
  property_code: string | null;
  expires_to: string;
}

export interface LifecycleTransition {
  name: string;
  from_states: string[];
  to_state: string;
  expiry: TransitionExpiry | null;
  inputs_at_execution: TransitionInput[];
  launches_forms_on_execution: TransitionFormLaunch[];
}

export interface LifecycleTemplatePayload {
  states: LifecycleState[];
  properties: LifecycleProperty[];
  transitions: LifecycleTransition[];
}

// ── API entities ──────────────────────────────────────────────────────────────

export interface LifecycleTemplate {
  id: string;
  tenant_id: string;
  equipment_class_id: string;
  current_version_id: string | null;
  is_active: boolean;
  created_at: string;
  created_by: string;
  last_modified_at: string;
  last_modified_by: string;
}

export interface LifecycleTemplateVersion {
  id: string;
  template_id: string;
  version_number: number;
  payload: LifecycleTemplatePayload;
  published_at: string;
  published_by: string;
  reason_for_change: string;
  e_signature_id: string;
}

export interface LifecycleVersionQueryParams {
  page?: number;
  size?: number;
  reasonSearch?: string;
  versionSearch?: string;
}

export interface LifecycleVersionListResponse {
  content: LifecycleTemplateVersion[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface LifecycleTemplateDraft {
  id: string;
  template_id: string;
  editor_user_id: string;
  payload: LifecycleTemplatePayload;
  last_saved_at: string;
}

// ── Request types ─────────────────────────────────────────────────────────────

export interface PublishDraftRequest {
  reason_for_change: string;
  e_signature_id: string;
}

export interface ArchiveTemplateRequest {
  reason_for_change: string;
  e_signature_id: string;
}

export interface ReactivateTemplateRequest {
  reason_for_change: string;
  e_signature_id: string;
}

// ── Response types ────────────────────────────────────────────────────────────

export interface LifecycleTemplateWithVersion extends LifecycleTemplate {
  current_version: LifecycleTemplateVersion | null;
}

// ── Validation warning (client-side, Story #1B AC5) ───────────────────────────

export type ValidationWarningType =
  | 'missing_initial_state'
  | 'multiple_initial_states'
  | 'orphan_state'
  | 'dead_end_state'
  | 'missing_state_ref'
  | 'missing_property_ref'
  | 'wrong_property_type'
  | 'required_no_default'
  | 'invalid_default_value'
  | 'incompatible_validation_rules'
  | 'duplicate_code'
  | 'invalid_code_format'
  | 'self_loop_transition';

export interface ValidationWarning {
  type: ValidationWarningType;
  message: string;
  panel: 'states' | 'properties' | 'transitions';
  target_id?: string;
}

// ── Lifecycle class template (camelCase response from GET /equipment-classes/{classId}/lifecycle-template) ──

export interface LifecycleClassState {
  stateCode: string;
  displayName: string;
  description: string;
  isInitial: boolean;
}

export interface LifecycleClassProperty {
  propertyCode: string;
  displayName: string;
  description: string;
  dataType: string;
  defaultValue: string;
  validationRules: Record<string, string>;
  isOperatorEditable: boolean;
  isRequired: boolean;
}

export interface LifecycleClassTransitionExpiry {
  isEnabled: boolean;
  durationSource: string;
  durationValue: number | null;
  durationUnit: string;
  propertyCode: string;
  expiresTo: string;
}

export interface LifecycleClassTransitionInput {
  name: string;
  dataType: string;
  isRequired: boolean;
}

export interface LifecycleClassFormLaunch {
  formTemplateId: string;
  timing: string;
  isRequired: boolean;
}

export interface LifecycleClassTransition {
  name: string;
  fromStates: string[];
  toState: string;
  expiry: LifecycleClassTransitionExpiry;
  inputsAtExecution: LifecycleClassTransitionInput[];
  launchesFormsOnExecution: LifecycleClassFormLaunch[];
}

export interface LifecycleClassPayload {
  states: LifecycleClassState[];
  properties: LifecycleClassProperty[];
  transitions: LifecycleClassTransition[];
}

export interface LifecycleClassTemplateResponse {
  id: string;
  templateId: string;
  version: string;
  isActive: boolean;
  payload: LifecycleClassPayload;
  publishedAt: string;
  publishedBy: string | null;
  reasonForChange: string;
  eSignatureId: string | null;
}

// ── Lifecycle class draft (camelCase response from POST /equipment-classes/{classId}/lifecycle-template/draft) ──

export interface LifecycleClassDraftResponse {
  id: string;
  templateId: string;
  editorUserId: string;
  payload: LifecycleClassPayload;
  lastSavedAt: string;
  basedOnVersionNumber: number;
}

// ── Empty payload factory ─────────────────────────────────────────────────────

export function createEmptyPayload(): LifecycleTemplatePayload {
  return { states: [], properties: [], transitions: [] };
}
