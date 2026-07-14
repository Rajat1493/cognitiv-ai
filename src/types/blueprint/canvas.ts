// ---------------------------------------------------------------------------
// Blueprint Studio — Canvas API DTOs and Drop Rule types
// Used by: src/lib/api/canvas.ts, Redux slice, CanvasNode, CanvasBreadcrumbs
// ---------------------------------------------------------------------------

import { BlueprintStatus } from '../blueprint';

// ── Drop rules (GET /api/v1/canvas/drop-rules) ────────────────────────────

export interface DropRuleMap {
  rule_map_version: string;
  /** parent object_type_code → array of allowed child object_type_codes */
  allowed_children: Record<string, string[]>;
  /** object_type_code → max self-nesting depth (inclusive) */
  self_nesting_caps: Record<string, number>;
  depth_rules: {
    warn_at_depth: number;
    block_at_depth: number;
  };
}

// ── Blueprint structure (GET /api/v1/blueprints/{id}/structure) ─────────

export interface BlueprintStructureNodeDto {
  node_id: string;
  parent_node_id: string | null;
  node_code: string;
  node_name: string;
  object_type_code: string;
  sequence_no: number;
  child_count: number;
  hitl_flag?: boolean;
}

export interface BlueprintStructureResponse {
  blueprint_id: string;
  blueprint_name: string;
  blueprint_type: string;
  version_id: string;
  version: string;
  status: BlueprintStatus;
  nodes: BlueprintStructureNodeDto[];
}

// ── Step children (GET /api/v1/canvas/steps/{id}/children) ──────────────

export interface DecisionRefDto {
  decision_id: string;
  decision_type: string;
  default_outcome_step_id: string;
  default_outcome_label: string;
}

export interface StepChildNodeDto {
  node_id: string;
  parent_node_id: string | null;
  node_code: string;
  node_name: string;
  object_type_code: string;
  display_order: number;
  current_depth: number;
  hitl_flag?: boolean;
  ontology_id?: string;
  /** TABLE columns only — field value feeds a decision condition expression */
  triggers_decision?: boolean;
  decision_ref?: DecisionRefDto;
  /** FRAGMENT_REF nodes only */
  fragment_id?: string;
  version?: string;
  resolved?: boolean;
  superseded?: boolean;
}

export interface StepSequencingDto {
  prev_step_id: string | null;
  next_step_id: string | null;
}

export interface StepChildrenResponse {
  step_id: string;
  children: StepChildNodeDto[];
  sequencing?: StepSequencingDto;
  decision_routes?: Array<{
    decision_id: string;
    outcome_label: string;
    target_step_id: string;
    display_order: number;
  }>;
}

// ── Field enrichment (GET /api/v1/fields/{id}/enrichment) ────────────────

export interface FieldValidationRuleDto {
  rule_id: string;
  rule_code: string;
  rule_scope: string;
  severity: string;
  dsl_expression: string;
}

export interface FieldEnrichmentResponse {
  field_id: string;
  field_code: string;
  field_data_type: string;
  is_required: boolean;
  is_read_only?: boolean;
  default_value?: string | null;
  placeholder?: string | null;
  uom?: string | null;
  validation_rules?: FieldValidationRuleDto[];
  gxp_flags?: Record<string, boolean>;
  enum_values?: string[];
  visibility_rule?: string | null;
  review_reason?: string | null;
}

// ── Breadcrumbs (GET /api/v1/canvas/breadcrumbs/{id}) ────────────────────

export interface BreadcrumbNodeDto {
  node_id: string;
  node_name: string;
  node_type: string;
  depth: number;
  /** Present only when this ancestor is a FRAGMENT_REF node */
  fragment_warning?: string;
}

export interface BreadcrumbsResponse {
  current_node_id: string;
  ancestors: BreadcrumbNodeDto[];
  current_depth: number;
}

// ── Validate drop (POST /api/v1/canvas/validate-drop) ────────────────────

export interface ValidateDropRequest {
  source_node_id: string;
  source_type: string;
  target_node_id: string;
  client_rule_map_version: string;
}

export interface ValidateDropResponse {
  allowed: boolean;
  reason: string;
  current_depth?: number;
  depth_after_drop?: number;
  depth_warning?: boolean;
  depth_block?: boolean;
  server_rule_map_version?: string;
  /** Only present when allowed === false due to a stale rule map */
  action_required?: 'REFRESH_RULE_MAP';
}
