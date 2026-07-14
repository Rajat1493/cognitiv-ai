// Blueprint Types
export enum BlueprintStatus {
  Draft = 'DRAFT',
  InGovernance = 'IN_GOVERNANCE',
  PendingReview = 'PENDING_REVIEW',
  PendingApproval = 'PENDING_APPROVAL',
  Approved = 'APPROVED',
  Effective = 'EFFECTIVE',
  Retired = 'RETIRED',
  Canceled = 'CANCELLED',
}

export const BlueprintReadonlyStatuses = new Set<BlueprintStatus>([
  BlueprintStatus.Canceled,
  BlueprintStatus.PendingReview,
]);

export enum BlueprintType {
  Form = 'FORM',
  Logbook = 'LOGBOOK',
  Recipe = 'RECIPE',
  Method = 'METHOD',
  Training = 'TRAINING',
  WorkOrder = 'WORK_ORDER',
}

export enum CanvasNodeType {
  Section = 'SECTION',
  Step = 'STEP',
  Instruction = 'INSTRUCTION',
  Field = 'FIELD',
  Parameter = 'PARAMETER',
  Group = 'GROUP',
  Decision = 'DECISION',
  Artifact = 'ARTIFACT',
  FragmentRef = 'FRAGMENT_REF',
}

// Summary (list view)
export interface BlueprintSummaryResponse {
  blueprintId: string;
  name: string;
  type: BlueprintType;
  status: BlueprintStatus;
  versionId: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  domainKeyId?: string;
}

// Canvas
export interface CanvasValidationRuleResponse {
  validationRuleId: string;
  ruleCode: string;
  ruleScope: string;
  ruleSeverity: string;
  dslExpression: string;
  active: boolean;
}

export interface CanvasNodeResponse {
  structureNodeId: string;
  parentNodeId: string | null;
  nodeCode: string;
  nodeName: string;
  nodeType: CanvasNodeType;
  nodeSemanticType: string;
  sequenceNo: number;
  instructionType: string;
  contentText: string;
  contextKey: string;
  structureJson: string;
  fragmentId: string | null;
  fragmentCode: string;
  fragmentName: string;
  parameterId: string | null;
  parameterCode: string;
  active: boolean;
  required: boolean;
  validationRules: CanvasValidationRuleResponse[];
}

export interface CanvasParameterResponse {
  parameterId: string;
  code: string;
  dataType: string;
  unit: string;
  sourceType: string;
  limits: string;
}

export interface CanvasResponse {
  blueprintId: string;
  blueprintName: string;
  blueprintType: BlueprintType;
  versionId: string;
  version: string;
  status: BlueprintStatus;
  nodes: CanvasNodeResponse[];
  parameters: CanvasParameterResponse[];
}

// Patch node properties
export interface PropertyChangeRequest {
  propertyName: string;
  previousValue: string;
  newValue: string;
  whyContext: string;
}

export interface PatchNodePropertiesRequest {
  changes: PropertyChangeRequest[];
}

export interface PatchNodePropertiesResponse {
  persistedPropertyNames: string[];
  newVersionNumber: number;
  auditIds: string[];
}

// Error shape
export interface BlueprintApiError {
  status: number;
  detail: string;
  conflicts?: unknown[];
}
