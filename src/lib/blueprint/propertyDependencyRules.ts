// =============================================================================
// Property panel dependency rules
// Source: Property Panel Spec xls (04/02/2026)
// A field is only active / visible when ALL listed dependency conditions are met.
// =============================================================================

export interface PropertyDependency {
  dependencyId: string;
  dependecyValue: string | boolean;
}

export const PROPERTY_DEPENDENCY_RULES: Readonly<Record<string, readonly PropertyDependency[]>> = {
  // ── DATA TAB ──

  CALCULATED_EXPRESSION: [
    {
      dependencyId: 'VALUE_SOURCE',
      dependecyValue: 'CALCULATED',
    },
  ],

  EXTERNAL_SOURCE: [
    { dependencyId: 'VALUE_SOURCE', dependecyValue: 'EXTERNAL_TAG' },
    { dependencyId: 'VALUE_SOURCE', dependecyValue: 'DATABASE_LOOKUP' },
  ],

  OFFLINE_FALLBACK: [
    { dependencyId: 'VALUE_SOURCE', dependecyValue: 'EXTERNAL_TAG' },
    { dependencyId: 'VALUE_SOURCE', dependecyValue: 'DATABASE_LOOKUP' },
  ],

  DECIMAL_PRECISION: [
    {
      dependencyId: 'DATA_TYPE',
      dependecyValue: 'DECIMAL',
    },
  ],

  ALLOWED_VALUES: [
    { dependencyId: 'CONTROL_TYPE', dependecyValue: 'DROPDOWN' },
    { dependencyId: 'CONTROL_TYPE', dependecyValue: 'RADIO_GROUP' },
    { dependencyId: 'CONTROL_TYPE', dependecyValue: 'MULTI_SELECT' },
  ],

  UNIT_OF_MEASURE: [
    { dependencyId: 'DATA_TYPE', dependecyValue: 'DECIMAL' },
    { dependencyId: 'DATA_TYPE', dependecyValue: 'INTEGER' },
  ],

  MEDIA_URL: [
    { dependencyId: 'INSTR_TYPE', dependecyValue: 'IMAGE' },
    { dependencyId: 'INSTR_TYPE', dependecyValue: 'VIDEO' },
    { dependencyId: 'INSTR_TYPE', dependecyValue: 'FILE' },
    { dependencyId: 'INSTR_TYPE', dependecyValue: 'LINK' },
  ],

  // ── VALIDATION TAB ──

  MINIMUM_VALUE: [
    { dependencyId: 'DATA_TYPE', dependecyValue: 'DECIMAL' },
    { dependencyId: 'DATA_TYPE', dependecyValue: 'INTEGER' },
  ],

  MAXIMUM_VALUE: [
    { dependencyId: 'DATA_TYPE', dependecyValue: 'DECIMAL' },
    { dependencyId: 'DATA_TYPE', dependecyValue: 'INTEGER' },
  ],

  MIN_LENGTH: [
    {
      dependencyId: 'DATA_TYPE',
      dependecyValue: 'STRING',
    },
  ],

  MAX_LENGTH: [
    {
      dependencyId: 'DATA_TYPE',
      dependecyValue: 'STRING',
    },
  ],

  EXCURSION_THRESHOLD_TYPE: [
    { dependencyId: 'EXCURSION_TYPE', dependecyValue: 'SOFT_WARNING' },
    { dependencyId: 'EXCURSION_TYPE', dependecyValue: 'HARD_STOP' },
    { dependencyId: 'EXCURSION_TYPE', dependecyValue: 'CONDITIONAL_STOP' },
    { dependencyId: 'EXCURSION_TYPE', dependecyValue: 'ESCALATION_REQUIRED' },
  ],

  REQUIRED_ACTION_ON_EXCURSION: [
    { dependencyId: 'EXCURSION_TYPE', dependecyValue: 'SOFT_WARNING' },
    { dependencyId: 'EXCURSION_TYPE', dependecyValue: 'HARD_STOP' },
    { dependencyId: 'EXCURSION_TYPE', dependecyValue: 'CONDITIONAL_STOP' },
    { dependencyId: 'EXCURSION_TYPE', dependecyValue: 'ESCALATION_REQUIRED' },
  ],

  BLOCK_COMPLETION_RULE: [
    {
      dependencyId: 'BLOCK_STEP_COMPLETION',
      dependecyValue: true,
    },
  ],

  // ── BEHAVIOR TAB ──

  AUTO_CALCULATE: [
    {
      dependencyId: 'VALUE_SOURCE',
      dependecyValue: 'CALCULATED',
    },
  ],

  // ── GENERAL TAB ──

  DISPLAY_STYLE: [
    {
      dependencyId: 'DECISION_TYPE',
      dependecyValue: 'APPROVAL',
    },
  ],

  // ── CONTEXT TAB ──

  CONTEXT_PROFILE: [
    {
      dependencyId: 'OVERWRITE_CONTEXT_FOR_THIS_NODE',
      dependecyValue: true,
    },
  ],

  // ── SECURITY TAB ──

  REVIEWER_ROLE: [
    { dependencyId: 'APPROVAL_WORKFLOW_TYPE', dependecyValue: 'TWO_STAGE (review then approval)' },
    {
      dependencyId: 'APPROVAL_WORKFLOW_TYPE',
      dependecyValue: 'MULTI_STAGE (review + multiple approval stages)',
    },
    {
      dependencyId: 'APPROVAL_WORKFLOW_TYPE',
      dependecyValue: 'CUSTOM (fully configurable stages)',
    },
  ],

  ADDITIONAL_APPROVER_STAGES: [
    {
      dependencyId: 'APPROVAL_WORKFLOW_TYPE',
      dependecyValue: 'MULTI_STAGE (review + multiple approval stages)',
    },
    {
      dependencyId: 'APPROVAL_WORKFLOW_TYPE',
      dependecyValue: 'CUSTOM (fully configurable stages)',
    },
  ],
} as const;
