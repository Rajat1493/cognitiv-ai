import type { BlueprintStatus } from './blueprint';

export interface ApiError {
  message: string;
  statusCode: number;
  details?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type UploadStatus = 'pending' | 'completed' | 'failed';

export interface IngestionRequestDto {
  description?: string;
  reasonCodeId?: string;
  module?: string;
}

export interface IngestionResponseDto {
  documentId: string;
  fileName: string;
  status: string;
  sourceUri: string;
  uploadedAt: string;
  schemaRunId: string;
  schemaStatus: string;
}

export interface StatusUpdateRequest {
  status: string;
  reasonCodeId?: string;
}

export interface Field {
  fieldId: string;
  fieldName: string;
  fieldValue: string;
  fieldConfidence: number;
  pageNumber: number;
  bbox: Record<string, unknown>;
}

export interface Page {
  pageId: string;
  pageNumber: number;
  textContent: string;
  confidence: number;
  ocrJson: Record<string, unknown>;
  extractedJson: Record<string, unknown>;
}

export interface DocumentDetailsDto {
  documentId: string;
  fileName: string;
  status: string;
  sourceUri: string;
  uploadedAt: string;
  pages: Page[];
  fields: Field[];
}

export interface StepResult {
  seq: number;
  node: string;
  timestamp: string;
  status: string;
}

export interface SchemaStatusResponse {
  run_id: string;
  status: string;
  next_node: string[];
  current_node: string;
  steps: StepResult[];
  logs: string[];
  error: string;
}

export interface SchemaOutputResponse {
  $schema: string;
  title: string;
  type: string;
  __ocr_confidence: number;
  __field_ocr_confidence: Record<string, number>;
  __file_type: string;
  __schema_family_id: string;
  __schema_version: string;
  properties: Record<string, unknown>;
  required: string[];
}

// ---------------------------------------------------------------------------
// Ontology Service — API response types (aligned with ontology-service DTOs)
// ---------------------------------------------------------------------------

export interface OntologyObjectTypeResponse {
  objectTypeId: string | null;
  objectTypeKeyId: string | null;
  tenantId: string | null;
  previousVersionId: string | null;
  baseObjectTypeId: string | null;
  code: string | null;
  name: string | null;
  /** Structural classifier: ARTIFACT, NODE, ENTITY, ACTIVITY, ASSET, etc. */
  objectKind: string | null;
  namespaceUri: string | null;
  termUri: string | null;
  sourceOntology: string | null;
  sourceTermCode: string | null;
  isExecutionCapable: boolean | null;
  isVersioned: boolean | null;
  isHierarchical: boolean | null;
  isSystemDefined: boolean | null;
  versionMajor: number | null;
  versionMinor: number | null;
  effectiveDate: string | null;
  expiryDate: string | null;
  isActive: boolean | null;
  changeReason: string | null;
  createdAt: string | null;
  createdBy: string | null;
  reasonCodeId: string | null;
}

export interface OntologyDomainResponse {
  domainId: string | null;
  domainKeyId: string | null;
  tenantId: string | null;
  previousVersionId: string | null;
  parentDomainId: string | null;
  code: string | null;
  name: string | null;
  description: string | null;
  isSystemDefined: boolean | null;
  versionMajor: number | null;
  versionMinor: number | null;
  effectiveDate: string | null;
  expiryDate: string | null;
  isActive: boolean | null;
  changeReason: string | null;
  createdAt: string | null;
  createdBy: string | null;
  reasonCodeId: string | null;
}

/**
 * A single ObjectType schema entry within a DomainSchemaResponse.
 * Contains the object type metadata plus all nested ontology data.
 * We only type the fields the palette currently needs; the rest is passed through as `unknown`.
 */
export interface OntologyObjectTypeSchemaResponse {
  objectType: OntologyObjectTypeResponse;
  domains: unknown[];
  versionRule: unknown | null;
  executionDefinition: unknown | null;
  attributeGroups: unknown[];
  attributeSets: unknown[];
  lifecycleStates: unknown[];
  stateTransitions: unknown[];
  objectLevelValidationRules: unknown[];
  outgoingRelationships: unknown[];
  incomingRelationships: unknown[];
}

/**
 * Response from GET /api/v1/domains/{keyId}/schema.
 * Contains the domain metadata and all object type schemas assigned to that domain.
 */
export interface OntologyDomainSchemaResponse {
  domain: OntologyDomainResponse;
  objectTypeSchemas: OntologyObjectTypeSchemaResponse[];
}

// ---------------------------------------------------------------------------
// Blueprint Studio — Canvas types
// ---------------------------------------------------------------------------

export type NodeType =
  | 'blueprint'
  | 'step'
  | 'section'
  | 'field'
  | 'field_group'
  | 'table'
  | 'instruction'
  | 'fragment'
  | 'fragment_ref'
  | 'decision';

export type ValidationState = 'valid' | 'invalid' | 'warning' | 'none';

export type FieldType = 'text' | 'number' | 'date' | 'boolean' | 'select' | 'multi_select';

/** Kind of a Decision outcome — determines icon and colour. */
export type DecisionOutcomeKind = 'pass' | 'fail' | 'custom';

/** A single branch of a Decision gateway node. */
export interface DecisionOutcome {
  id: string;
  /** Display label (e.g. "Pass", "Fail", or any custom name). */
  label: string;
  /** Visual style hint — pass=green, fail=red, custom=neutral. */
  kind: DecisionOutcomeKind;
  /** The step this outcome leads to (wire-up handled in S8+). */
  nextStepId?: string;
  /** Condition expression — the value of this field triggers this outcome. */
  expression?: string;
  /** Evaluation order for this outcome branch (DECISION_ROUTES_TO_STEP.display_order). */
  displayOrder: number;
  /** Escalation flag — marks this outcome as an escalation path. */
  isEscalated?: boolean;
}

export interface CanvasNode {
  id: string;
  type: NodeType;
  name: string;
  /** Overrides `name` for display on the canvas — set via the Display Label property in the panel. */
  displayLabel?: string;
  parentId: string | null;
  order: number;
  validationState: ValidationState;
  required?: boolean;
  description?: string;
  fieldType?: FieldType;
  /** Current / default value shown on Field nodes on the canvas. */
  fieldValue?: string;
  /** Icon ID from ICON_OPTIONS — rendered before the node name on the canvas. */
  iconId?: string;
  /** Decision-only: outcome branches shown in the gateway UI. */
  outcomes?: DecisionOutcome[];
  /** Property panel definition fetched from the API at creation time. Field values are stored inline on each FullPanelField. */
  properties?: import('@/types/blueprint/propertyPanel').FullPanelTab[] | null;
  // ── Fields populated from Neo4j step-children / blueprint structure ──────
  /** HITL (Human-in-the-loop) review flag — true = LOW_CONFIDENCE, needs reviewer action. */
  hitlFlag?: boolean;
  /** Ontology term ID this node is an instance of. */
  ontologyId?: string;
  /** Absolute depth in the canvas tree (0 = blueprint root). */
  currentDepth?: number;
  /** Number of direct children (from structure stub; 0 once children are loaded). */
  childCount?: number;
  /** TABLE columns only — field value feeds a Decision condition expression. */
  triggersDecision?: boolean;
  /** Present on TABLE column nodes that trigger a Decision. */
  decisionRef?: import('@/types/blueprint/canvas').DecisionRefDto;
  /** Previous/next step IDs in execution sequence (populated on Step nodes from Neo4j). */
  sequencing?: { prevStepId: string | null; nextStepId: string | null };
  // ── FRAGMENT_REF specific fields ─────────────────────────────────────────
  fragmentId?: string;
  /** Whether the referenced fragment version has been resolved (confirmed match). */
  resolved?: boolean;
  /** Whether the referenced fragment version has been superseded by a newer version. */
  superseded?: boolean;
  /** Fragment version string (populated for fragment_ref nodes). */
  version?: string;
}

export interface CanvasNodeDto {
  nodeId: string;
  parentId?: string | null;
  nodeCode?: string;
  nodeName: string;
  nodeType: string;
  nodeSemanticType?: string;
  sequenceNo: number;
  /** Tab-id → field-id → full FullPanelField object, as persisted by saveCanvas */
  properties?: Record<string, Record<string, unknown>>;
}

export interface GetCanvasResponse {
  blueprintId: string;
  blueprintName: string;
  blueprintType: string;
  versionId: string;
  version: string;
  status: BlueprintStatus;
  nodes: CanvasNodeDto[];
}

export interface BlueprintMeta {
  domain: string;
  module: string;
  version: string;
}

export interface BlueprintStudioState {
  nodes: CanvasNode[];
  selectedNodeId: string | null;
  viewMode: 'visual' | 'code';
  lastModified: string | null;
  zoom: number;
  collapsedNodes: string[];
  undoHistory: CanvasNode[][];
  /** ID of a newly-created node waiting to enter inline-rename mode (S12). */
  pendingEditNodeId: string | null;
  blueprintId: string | null;
  versionId: string | null;
  blueprintName: string | null;
  blueprintType: string | null;
  version: string | null;
  status: BlueprintStatus | null;
  // ── Lazy-load tracking ───────────────────────────────────────────────────
  /** Set of step IDs whose children have been loaded from the canvas service. */
  loadedStepIds: string[];
  /** Count of nodes with hitl_flag === true (unresolved AI classifications). */
  hitlPendingCount: number;
  // ── Drop rules ───────────────────────────────────────────────────────────
  /** Active drop rule map used for client-side DnD type validation. */
  dropRulesMap: import('@/types/blueprint/canvas').DropRuleMap;
  /** Version string of the currently active drop rule map. */
  dropRulesVersion: string;
  /** true = DnD is enabled; false = server rule map fetch failed (Stage 2). */
  dropRulesAvailable: boolean;
  readonly: boolean;
}

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  status: UploadStatus;
  progress?: number;
  error?: string;
  /** Populated immediately after a successful upload (before polling completes). */
  documentId?: string;
  /** The AI schema run ID returned by the upload endpoint — used to poll schema status. */
  schemaRunId?: string;
  /** Populated after polling confirms the document status is 'completed'. */
  documentDetails?: DocumentDetailsDto;
  /** Populated after the schema pipeline completes — consumed by Blueprint Studio. */
  schemaOutput?: SchemaOutputResponse;
}
