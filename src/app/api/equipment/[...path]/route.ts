import { type NextRequest, NextResponse } from 'next/server';

import { proxyRequest } from '@/lib/api/proxy';
import { EQUIPMENT_CLASSES } from '@/components/equipment-master/equipmentClassesData';
import type { GateConfigListResponse } from '@/types/equipment';
import type {
  LifecycleTemplate,
  LifecycleTemplateDraft,
  LifecycleTemplatePayload,
  LifecycleTemplateVersion,
  LifecycleTemplateWithVersion,
} from '@/types/lifecycle';
import { createEmptyPayload } from '@/types/lifecycle';

const DUMMY_GATE_CONFIGS: GateConfigListResponse = {
  content: [
    { id: '1', name: 'qualification_required', default: true },
    { id: '2', name: 'cleaning_verification_required', default: false },
    { id: '3', name: 'cip_sip_required', default: false },
    { id: '4', name: 'pm_required', default: true },
    { id: '5', name: 'condition_monitoring_optional', default: false },
    { id: '6', name: 'iq_oq_pq_mandatory', default: false },
    { id: '7', name: 'cycle_validation_required', default: false },
    { id: '8', name: 'esig_required', default: false },
    { id: '9', name: 'method_traceability_required', default: false },
    { id: '10', name: 'daily_check_required', default: false },
    { id: '11', name: 'fill_volume_validation', default: false },
    { id: '12', name: 'filter_change_tracking', default: false },
    { id: '13', name: 'em_link_required', default: false },
  ],
  page: 1,
  size: 20,
  totalElements: 13,
  totalPages: 1,
};

export const dynamic = 'force-dynamic';

// ── In-memory lifecycle template store (dummy dev) ───────────────────────────
const lifecycleTemplates = new Map<string, LifecycleTemplate>();
const lifecycleVersions = new Map<string, LifecycleTemplateVersion[]>();
const lifecycleDrafts = new Map<string, LifecycleTemplateDraft>();

function draftKey(templateId: string, userId: string) {
  return `${templateId}::${userId}`;
}

const DUMMY_USER_ID = '00000000-0000-0000-0000-000000000099';
const DUMMY_TENANT_ID = '00000000-0000-0000-0000-000000000001';

function findTemplateByClassId(classId: string): LifecycleTemplate | undefined {
  for (const t of lifecycleTemplates.values()) {
    if (t.equipment_class_id === classId) return t;
  }
  return undefined;
}

// ── In-memory equipment-class version store (dummy dev) ──────────────────────
interface EquipmentClassVersion {
  id: string;
  classCode: string;
  name: string;
  description: string;
  version: string;
  versionNumber: number;
  reasonForChange: string;
  createdAt: string;
  createdBy: string;
  criticalityDefault: string;
  gxpDefault: string;
  domainFlagDefaults: string[];
  calibrationIntervalDaysDefault: number | null;
  pmIntervalDaysDefault: number | null;
  requalificationIntervalDaysDefault: number | null;
}

const equipmentClassVersions = new Map<string, EquipmentClassVersion[]>();

function seedEquipmentClassVersions() {
  if (equipmentClassVersions.size > 0) return; // already seeded
  for (const cls of EQUIPMENT_CLASSES) {
    const versions: EquipmentClassVersion[] = [
      {
        id: crypto.randomUUID(),
        classCode: cls.classCode,
        name: cls.name,
        description: cls.description,
        version: '1.0',
        versionNumber: 1,
        reasonForChange: 'Initial creation of equipment class',
        createdAt: '2024-11-01T10:00:00.000Z',
        createdBy: 'admin@bhrigulabs.com',
        criticalityDefault: cls.criticalityDefault,
        gxpDefault: cls.gxpDefault ?? '',
        domainFlagDefaults: cls.domainFlagDefaults ?? [],
        calibrationIntervalDaysDefault: cls.calibrationIntervalDaysDefault ?? null,
        pmIntervalDaysDefault: cls.pmIntervalDaysDefault ?? null,
        requalificationIntervalDaysDefault: cls.requalificationIntervalDaysDefault ?? null,
      },
    ];
    equipmentClassVersions.set(cls.classCode, versions);
  }
}

// ── Default lifecycle payloads per equipment class ───────────────────────────

const DEFAULT_PAYLOADS: Record<string, LifecycleTemplatePayload> = {
  // Reactor or Vessel
  '10000000-0000-0000-0000-000000000001': {
    states: [
      { state_code: 'idle', display_name: 'Idle', is_initial: true },
      { state_code: 'cleaned', display_name: 'Cleaned', is_initial: false },
      { state_code: 'in_use', display_name: 'In Use', is_initial: false },
      { state_code: 'dirty', display_name: 'Dirty', is_initial: false },
      { state_code: 'maintenance', display_name: 'Under Maintenance', is_initial: false },
      { state_code: 'out_of_service', display_name: 'Out of Service', is_initial: false },
    ],
    properties: [
      { property_code: 'clean_expiry_hours', display_name: 'Clean Hold Time (hours)', description: 'Maximum hours equipment remains in Cleaned state before requiring re-clean.', data_type: 'duration', is_required: true, operator_editable: false, default_value: 4320, validation_rules: { min_minutes: 60, max_minutes: 10080 } },
      { property_code: 'batch_id', display_name: 'Current Batch ID', description: 'Batch identifier currently loaded.', data_type: 'string', is_required: false, operator_editable: true, default_value: null, validation_rules: { regex: '^[A-Z]{2,4}-\\d{4,8}$' } },
      { property_code: 'cip_validated', display_name: 'CIP Validated', description: 'Whether CIP cycle has been validated for this vessel.', data_type: 'boolean', is_required: true, operator_editable: false, default_value: false, validation_rules: null },
    ],
    transitions: [
      { name: 'clean', from_states: ['idle', 'dirty'], to_state: 'cleaned', expiry: { enabled: true, duration_source: 'from_property', duration_value: null, duration_unit: 'minutes', property_code: 'clean_expiry_hours', expires_to: 'dirty' }, inputs_at_execution: [{ name: 'cleaning_agent', data_type: 'string', required: true }, { name: 'operator_initials', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'start_batch', from_states: ['cleaned'], to_state: 'in_use', expiry: null, inputs_at_execution: [{ name: 'batch_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'end_batch', from_states: ['in_use'], to_state: 'dirty', expiry: null, inputs_at_execution: [{ name: 'yield_kg', data_type: 'decimal', required: false }], launches_forms_on_execution: [] },
      { name: 'send_to_maintenance', from_states: ['idle', 'dirty'], to_state: 'maintenance', expiry: null, inputs_at_execution: [{ name: 'work_order_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'return_from_maintenance', from_states: ['maintenance'], to_state: 'idle', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
      { name: 'decommission', from_states: ['idle', 'dirty', 'maintenance'], to_state: 'out_of_service', expiry: null, inputs_at_execution: [{ name: 'reason', data_type: 'string', required: true }], launches_forms_on_execution: [] },
    ],
  },

  // Autoclave or Steriliser
  '10000000-0000-0000-0000-000000000003': {
    states: [
      { state_code: 'available', display_name: 'Available', is_initial: true },
      { state_code: 'loading', display_name: 'Loading', is_initial: false },
      { state_code: 'running_cycle', display_name: 'Running Cycle', is_initial: false },
      { state_code: 'cooling', display_name: 'Cooling', is_initial: false },
      { state_code: 'unloading', display_name: 'Unloading', is_initial: false },
      { state_code: 'maintenance', display_name: 'Under Maintenance', is_initial: false },
      { state_code: 'failed', display_name: 'Cycle Failed', is_initial: false },
    ],
    properties: [
      { property_code: 'cycle_time_minutes', display_name: 'Cycle Duration (min)', description: 'Standard sterilisation cycle duration.', data_type: 'duration', is_required: true, operator_editable: false, default_value: 45, validation_rules: { min_minutes: 15, max_minutes: 240 } },
      { property_code: 'load_pattern_id', display_name: 'Load Pattern', description: 'Validated load pattern reference.', data_type: 'string', is_required: true, operator_editable: true, default_value: null, validation_rules: null },
      { property_code: 'temperature_setpoint_c', display_name: 'Temperature Setpoint (C)', description: null, data_type: 'integer', is_required: true, operator_editable: false, default_value: 121, validation_rules: { min: 100, max: 140 } },
    ],
    transitions: [
      { name: 'begin_loading', from_states: ['available'], to_state: 'loading', expiry: null, inputs_at_execution: [{ name: 'load_pattern_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'start_cycle', from_states: ['loading'], to_state: 'running_cycle', expiry: { enabled: true, duration_source: 'from_property', duration_value: null, duration_unit: 'minutes', property_code: 'cycle_time_minutes', expires_to: 'cooling' }, inputs_at_execution: [], launches_forms_on_execution: [] },
      { name: 'cycle_complete', from_states: ['running_cycle'], to_state: 'cooling', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
      { name: 'unload', from_states: ['cooling'], to_state: 'unloading', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
      { name: 'release', from_states: ['unloading'], to_state: 'available', expiry: null, inputs_at_execution: [{ name: 'bi_result', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'cycle_failure', from_states: ['running_cycle'], to_state: 'failed', expiry: null, inputs_at_execution: [{ name: 'failure_code', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'resolve_failure', from_states: ['failed'], to_state: 'available', expiry: null, inputs_at_execution: [{ name: 'corrective_action', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'send_to_maintenance', from_states: ['available', 'failed'], to_state: 'maintenance', expiry: null, inputs_at_execution: [{ name: 'work_order_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'return_from_maintenance', from_states: ['maintenance'], to_state: 'available', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
    ],
  },

  // HPLC or Chromatograph
  '10000000-0000-0000-0000-000000000004': {
    states: [
      { state_code: 'standby', display_name: 'Standby', is_initial: true },
      { state_code: 'calibrated', display_name: 'Calibrated', is_initial: false },
      { state_code: 'in_analysis', display_name: 'In Analysis', is_initial: false },
      { state_code: 'cal_due', display_name: 'Calibration Due', is_initial: false },
      { state_code: 'maintenance', display_name: 'Under Maintenance', is_initial: false },
      { state_code: 'out_of_service', display_name: 'Out of Service', is_initial: false },
    ],
    properties: [
      { property_code: 'cal_expiry_hours', display_name: 'Calibration Valid (hours)', description: 'Hours after calibration before re-cal is required.', data_type: 'duration', is_required: true, operator_editable: false, default_value: 43200, validation_rules: { min_minutes: 1440, max_minutes: 262800 } },
      { property_code: 'column_lot', display_name: 'Column Lot Number', description: null, data_type: 'string', is_required: false, operator_editable: true, default_value: null, validation_rules: null },
      { property_code: 'injection_count', display_name: 'Injection Count', description: 'Cumulative injection count for current column.', data_type: 'integer', is_required: false, operator_editable: true, default_value: 0, validation_rules: { min: 0, max: 100000 } },
    ],
    transitions: [
      { name: 'calibrate', from_states: ['standby', 'cal_due'], to_state: 'calibrated', expiry: { enabled: true, duration_source: 'from_property', duration_value: null, duration_unit: 'minutes', property_code: 'cal_expiry_hours', expires_to: 'cal_due' }, inputs_at_execution: [{ name: 'cal_standard_lot', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'start_analysis', from_states: ['calibrated'], to_state: 'in_analysis', expiry: null, inputs_at_execution: [{ name: 'method_id', data_type: 'string', required: true }, { name: 'sample_set_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'end_analysis', from_states: ['in_analysis'], to_state: 'calibrated', expiry: null, inputs_at_execution: [{ name: 'run_count', data_type: 'integer', required: true }], launches_forms_on_execution: [] },
      { name: 'send_to_maintenance', from_states: ['standby', 'cal_due'], to_state: 'maintenance', expiry: null, inputs_at_execution: [{ name: 'work_order_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'return_from_maintenance', from_states: ['maintenance'], to_state: 'standby', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
      { name: 'decommission', from_states: ['standby', 'cal_due', 'maintenance'], to_state: 'out_of_service', expiry: null, inputs_at_execution: [{ name: 'reason', data_type: 'string', required: true }], launches_forms_on_execution: [] },
    ],
  },

  // Balance or Scale
  '10000000-0000-0000-0000-000000000005': {
    states: [
      { state_code: 'ready', display_name: 'Ready', is_initial: true },
      { state_code: 'daily_check_passed', display_name: 'Daily Check Passed', is_initial: false },
      { state_code: 'in_use', display_name: 'In Use', is_initial: false },
      { state_code: 'check_failed', display_name: 'Check Failed', is_initial: false },
      { state_code: 'cal_due', display_name: 'Calibration Due', is_initial: false },
      { state_code: 'out_of_service', display_name: 'Out of Service', is_initial: false },
    ],
    properties: [
      { property_code: 'daily_check_expiry', display_name: 'Daily Check Valid (min)', description: 'Minutes a daily check remains valid.', data_type: 'duration', is_required: true, operator_editable: false, default_value: 1440, validation_rules: { min_minutes: 480, max_minutes: 1440 } },
      { property_code: 'measurement_uncertainty', display_name: 'Measurement Uncertainty (mg)', description: null, data_type: 'decimal', is_required: true, operator_editable: false, default_value: 0.1, validation_rules: { min: 0.001, max: 10 } },
    ],
    transitions: [
      { name: 'perform_daily_check', from_states: ['ready', 'cal_due'], to_state: 'daily_check_passed', expiry: { enabled: true, duration_source: 'from_property', duration_value: null, duration_unit: 'minutes', property_code: 'daily_check_expiry', expires_to: 'ready' }, inputs_at_execution: [{ name: 'reference_weight_g', data_type: 'decimal', required: true }, { name: 'measured_weight_g', data_type: 'decimal', required: true }], launches_forms_on_execution: [] },
      { name: 'start_weighing', from_states: ['daily_check_passed'], to_state: 'in_use', expiry: null, inputs_at_execution: [{ name: 'batch_id', data_type: 'string', required: false }], launches_forms_on_execution: [] },
      { name: 'finish_weighing', from_states: ['in_use'], to_state: 'daily_check_passed', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
      { name: 'fail_check', from_states: ['ready'], to_state: 'check_failed', expiry: null, inputs_at_execution: [{ name: 'deviation_mg', data_type: 'decimal', required: true }], launches_forms_on_execution: [] },
      { name: 'resolve_failure', from_states: ['check_failed'], to_state: 'ready', expiry: null, inputs_at_execution: [{ name: 'corrective_action', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'decommission', from_states: ['ready', 'check_failed'], to_state: 'out_of_service', expiry: null, inputs_at_execution: [{ name: 'reason', data_type: 'string', required: true }], launches_forms_on_execution: [] },
    ],
  },

  // pH Meter or Probe
  '10000000-0000-0000-0000-000000000006': {
    states: [
      { state_code: 'standby', display_name: 'Standby', is_initial: true },
      { state_code: 'calibrated', display_name: 'Calibrated', is_initial: false },
      { state_code: 'in_use', display_name: 'In Use', is_initial: false },
      { state_code: 'cal_expired', display_name: 'Calibration Expired', is_initial: false },
      { state_code: 'out_of_service', display_name: 'Out of Service', is_initial: false },
    ],
    properties: [
      { property_code: 'cal_valid_minutes', display_name: 'Calibration Valid (min)', description: 'How long calibration remains valid before re-cal.', data_type: 'duration', is_required: true, operator_editable: false, default_value: 480, validation_rules: { min_minutes: 60, max_minutes: 1440 } },
      { property_code: 'buffer_lot', display_name: 'Calibration Buffer Lot', description: null, data_type: 'string', is_required: false, operator_editable: true, default_value: null, validation_rules: null },
    ],
    transitions: [
      { name: 'calibrate', from_states: ['standby', 'cal_expired'], to_state: 'calibrated', expiry: { enabled: true, duration_source: 'from_property', duration_value: null, duration_unit: 'minutes', property_code: 'cal_valid_minutes', expires_to: 'cal_expired' }, inputs_at_execution: [{ name: 'buffer_4_lot', data_type: 'string', required: true }, { name: 'buffer_7_lot', data_type: 'string', required: true }, { name: 'slope_percent', data_type: 'decimal', required: true }], launches_forms_on_execution: [] },
      { name: 'start_measurement', from_states: ['calibrated'], to_state: 'in_use', expiry: null, inputs_at_execution: [{ name: 'sample_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'end_measurement', from_states: ['in_use'], to_state: 'calibrated', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
      { name: 'decommission', from_states: ['standby', 'cal_expired'], to_state: 'out_of_service', expiry: null, inputs_at_execution: [{ name: 'reason', data_type: 'string', required: true }], launches_forms_on_execution: [] },
    ],
  },

  // Filler or Dispenser
  '10000000-0000-0000-0000-000000000007': {
    states: [
      { state_code: 'idle', display_name: 'Idle', is_initial: true },
      { state_code: 'cleaned', display_name: 'Cleaned', is_initial: false },
      { state_code: 'setup', display_name: 'Line Setup', is_initial: false },
      { state_code: 'running', display_name: 'Running', is_initial: false },
      { state_code: 'dirty', display_name: 'Dirty', is_initial: false },
      { state_code: 'maintenance', display_name: 'Under Maintenance', is_initial: false },
    ],
    properties: [
      { property_code: 'clean_hold_minutes', display_name: 'Clean Hold Time (min)', description: 'Max time equipment can stay cleaned before use.', data_type: 'duration', is_required: true, operator_editable: false, default_value: 2880, validation_rules: { min_minutes: 60, max_minutes: 7200 } },
      { property_code: 'fill_volume_ml', display_name: 'Target Fill Volume (mL)', description: null, data_type: 'decimal', is_required: true, operator_editable: true, default_value: null, validation_rules: { min: 0.1, max: 10000 } },
    ],
    transitions: [
      { name: 'clean', from_states: ['idle', 'dirty'], to_state: 'cleaned', expiry: { enabled: true, duration_source: 'from_property', duration_value: null, duration_unit: 'minutes', property_code: 'clean_hold_minutes', expires_to: 'dirty' }, inputs_at_execution: [{ name: 'cleaning_agent', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'setup_line', from_states: ['cleaned'], to_state: 'setup', expiry: null, inputs_at_execution: [{ name: 'product_code', data_type: 'string', required: true }, { name: 'target_volume_ml', data_type: 'decimal', required: true }], launches_forms_on_execution: [] },
      { name: 'start_fill', from_states: ['setup'], to_state: 'running', expiry: null, inputs_at_execution: [{ name: 'batch_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'stop_fill', from_states: ['running'], to_state: 'dirty', expiry: null, inputs_at_execution: [{ name: 'units_filled', data_type: 'integer', required: true }], launches_forms_on_execution: [] },
      { name: 'send_to_maintenance', from_states: ['idle', 'dirty'], to_state: 'maintenance', expiry: null, inputs_at_execution: [{ name: 'work_order_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'return_from_maintenance', from_states: ['maintenance'], to_state: 'idle', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
    ],
  },

  // HVAC or Cleanroom Unit
  '10000000-0000-0000-0000-000000000008': {
    states: [
      { state_code: 'operational', display_name: 'Operational', is_initial: true },
      { state_code: 'alarm', display_name: 'Alarm', is_initial: false },
      { state_code: 'maintenance', display_name: 'Under Maintenance', is_initial: false },
      { state_code: 'shutdown', display_name: 'Shutdown', is_initial: false },
    ],
    properties: [
      { property_code: 'filter_life_minutes', display_name: 'Filter Life (min)', description: 'Remaining filter life in minutes before change-out.', data_type: 'duration', is_required: true, operator_editable: false, default_value: 131400, validation_rules: { min_minutes: 1440, max_minutes: 525600 } },
      { property_code: 'area_classification', display_name: 'Area Classification', description: null, data_type: 'enum_single', is_required: true, operator_editable: false, default_value: 'Grade_C', validation_rules: { allowed_values: ['Grade_A', 'Grade_B', 'Grade_C', 'Grade_D', 'Unclassified'] } },
    ],
    transitions: [
      { name: 'trigger_alarm', from_states: ['operational'], to_state: 'alarm', expiry: null, inputs_at_execution: [{ name: 'alarm_code', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'acknowledge_alarm', from_states: ['alarm'], to_state: 'operational', expiry: null, inputs_at_execution: [{ name: 'corrective_action', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'send_to_maintenance', from_states: ['operational', 'alarm'], to_state: 'maintenance', expiry: null, inputs_at_execution: [{ name: 'work_order_id', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'return_from_maintenance', from_states: ['maintenance'], to_state: 'operational', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
      { name: 'shutdown_unit', from_states: ['operational', 'alarm', 'maintenance'], to_state: 'shutdown', expiry: null, inputs_at_execution: [{ name: 'reason', data_type: 'string', required: true }], launches_forms_on_execution: [] },
      { name: 'restart', from_states: ['shutdown'], to_state: 'operational', expiry: null, inputs_at_execution: [], launches_forms_on_execution: [] },
    ],
  },
};

// ── Seed lifecycle store on module load ──────────────────────────────────────
(function seedLifecycleData() {
  const now = '2026-04-28T09:00:00.000Z';
  for (const [classId, payload] of Object.entries(DEFAULT_PAYLOADS)) {
    const templateId = `lifecycle-tmpl-${classId}`;
    const versionId = `lifecycle-ver-${classId}`;

    const template: LifecycleTemplate = {
      id: templateId,
      tenant_id: DUMMY_TENANT_ID,
      equipment_class_id: classId,
      current_version_id: versionId,
      is_active: true,
      created_at: now,
      created_by: DUMMY_USER_ID,
      last_modified_at: now,
      last_modified_by: DUMMY_USER_ID,
    };

    const version: LifecycleTemplateVersion = {
      id: versionId,
      template_id: templateId,
      version_number: 1,
      payload: structuredClone(payload),
      published_at: now,
      published_by: DUMMY_USER_ID,
      reason_for_change: 'Initial lifecycle definition.',
      e_signature_id: crypto.randomUUID(),
    };

    lifecycleTemplates.set(templateId, template);
    lifecycleVersions.set(templateId, [version]);
  }
})();

/**
 * Equipment classes API route.
 *
 * When EQUIPMENT_SERVICE_URL is configured, all requests are proxied to the
 * real backend. When the env var is absent (local dev / pre-deploy), the
 * handler returns dummy data so the UI can be developed end-to-end.
 *
 * To switch to the real API, just set EQUIPMENT_SERVICE_URL — no code changes.
 */

const baseUrl = process.env.EQUIPMENT_SERVICE_URL;

async function handler(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;

  // ── Real backend available → proxy everything ──────────────────────────
  if (baseUrl) {
    return proxyRequest(request, {
      serviceName: 'equipment',
      baseUrl,
      path,
    });
  }

  // ── No backend → serve dummy data ─────────────────────────────────────
  const joined = path.join('/');

  // GET /api/equipment/gate-configs
  if (request.method === 'GET' && joined === 'gate-configs') {
    return NextResponse.json(DUMMY_GATE_CONFIGS);
  }

  // GET /api/equipment/equipment-classes
  if (request.method === 'GET' && joined === 'equipment-classes') {
    const { searchParams } = request.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
    const size = Math.max(1, parseInt(searchParams.get('size') ?? '20', 10));
    const search = (searchParams.get('search') ?? '').toLowerCase();
    const sortBy = searchParams.get('sortBy') ?? 'name';
    const sortDirection = searchParams.get('sortDirection') ?? 'asc';
    const status = searchParams.get('status') ?? 'active';
    const domainFlags = searchParams.getAll('domainFlags');

    let filtered = EQUIPMENT_CLASSES;

    // Status filter
    if (status === 'active') {
      filtered = filtered.filter((c) => c.isActive);
    } else if (status === 'inactive') {
      filtered = filtered.filter((c) => !c.isActive);
    }

    // Domain flags filter
    if (domainFlags.length > 0) {
      filtered = filtered.filter((c) => {
        const flags: string[] = c.domainFlagDefaults ?? [];
        return domainFlags.some((f) => flags.includes(f));
      });
    }

    // Search filter
    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.classCode.toLowerCase().includes(search) ||
          (c.description && c.description.toLowerCase().includes(search)),
      );
    }

    const sorted = [...filtered].sort((a, b) => {
      const dir = sortDirection === 'desc' ? -1 : 1;
      switch (sortBy) {
        case 'name':
          return dir * a.name.localeCompare(b.name);
        case 'classCode':
          return dir * a.classCode.localeCompare(b.classCode);
        case 'lastModifiedAt':
        default:
          return dir * a.createdAt.localeCompare(b.createdAt);
      }
    });

    const totalElements = sorted.length;
    const totalPages = Math.ceil(totalElements / size);
    const start = (page - 1) * size;
    const content = sorted.slice(start, start + size);

    return NextResponse.json({ content, page, size, totalElements, totalPages });
  }

  // GET /api/equipment/equipment-classes/{classId}/versions (paginated equipment class versions)
  if (request.method === 'GET' && /^equipment-classes\/[^/]+\/versions$/.test(joined)) {
    seedEquipmentClassVersions();
    const classId = decodeURIComponent(path[1]);
    const allVersions = equipmentClassVersions.get(classId) ?? [];

    // Filters
    const { searchParams: ecvParams } = request.nextUrl;
    const reasonSearch = ecvParams.get('reasonSearch')?.toLowerCase() ?? '';
    const fromDate = ecvParams.get('fromDate');
    const toDate = ecvParams.get('toDate');
    const createdByFilter = ecvParams.get('createdBy')?.toLowerCase() ?? '';

    let filtered = allVersions;
    if (reasonSearch) {
      filtered = filtered.filter((v) => v.reasonForChange.toLowerCase().includes(reasonSearch));
    }
    if (fromDate) {
      const from = new Date(fromDate).getTime();
      filtered = filtered.filter((v) => new Date(v.createdAt).getTime() >= from);
    }
    if (toDate) {
      const to = new Date(toDate).getTime();
      filtered = filtered.filter((v) => new Date(v.createdAt).getTime() <= to);
    }
    if (createdByFilter) {
      filtered = filtered.filter((v) => v.createdBy.toLowerCase().includes(createdByFilter));
    }

    // Pagination
    const page = parseInt(ecvParams.get('page') ?? '1', 10);
    const size = parseInt(ecvParams.get('size') ?? '20', 10);
    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    const start = (page - 1) * size;
    const content = filtered.slice(start, start + size);

    return NextResponse.json({ content, page, size, totalElements, totalPages });
  }

  // GET /api/equipment/equipment-classes/{classId}/versions/{version} (single equipment class version)
  if (request.method === 'GET' && /^equipment-classes\/[^/]+\/versions\/[^/]+$/.test(joined)) {
    seedEquipmentClassVersions();
    const classId = decodeURIComponent(path[1]);
    const versionParam = decodeURIComponent(path[3]);
    const allVersions = equipmentClassVersions.get(classId) ?? [];
    const version = allVersions.find(
      (v) => v.version === versionParam || v.id === versionParam || String(v.versionNumber) === versionParam,
    );
    if (!version) {
      return NextResponse.json(
        { error: 'not_found', message: `Version "${versionParam}" not found.` },
        { status: 404 },
      );
    }
    return NextResponse.json(version);
  }

  // GET /api/equipment/equipment-classes/{classCode}
  if (request.method === 'GET' && joined.startsWith('equipment-classes/')) {
    const classCode = decodeURIComponent(path[1]);
    const found = EQUIPMENT_CLASSES.find((c) => c.classCode === classCode);
    if (!found) {
      return NextResponse.json(
        { error: 'not_found', message: `Equipment class "${classCode}" not found.` },
        { status: 404 },
      );
    }
    return NextResponse.json(found);
  }

  // POST /api/equipment/equipment-classes
  if (request.method === 'POST' && joined === 'equipment-classes') {
    const body = await request.json();
    return NextResponse.json(body, { status: 201 });
  }

  // PATCH /api/equipment/equipment-classes/{id}
  if (request.method === 'PATCH' && joined.startsWith('equipment-classes/')) {
    const id = decodeURIComponent(path[1]);
    const body = await request.json();
    const found = EQUIPMENT_CLASSES.find((c) => c.id === id || c.classCode === id);
    if (!found) {
      return NextResponse.json(
        { error: 'not_found', message: `Equipment class "${id}" not found.` },
        { status: 404 },
      );
    }
    return NextResponse.json({ ...found, ...body });
  }

  // GET /api/equipment/equipment-classes/{classId}/lifecycle-template
  if (request.method === 'GET' && /^equipment-classes\/[^/]+\/lifecycle-template$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const versions = lifecycleVersions.get(template.id) ?? [];
    const latest = versions.length > 0 ? versions[versions.length - 1] : null;
    if (!latest) {
      return NextResponse.json(
        { error: 'not_found', message: 'No published version found.' },
        { status: 404 },
      );
    }
    // Return camelCase response
    return NextResponse.json({
      id: latest.id,
      templateId: latest.template_id,
      version: `${latest.version_number}.0`,
      payload: {
        states: latest.payload.states.map((s) => ({
          stateCode: s.state_code,
          displayName: s.display_name,
          description: '',
          isInitial: s.is_initial,
        })),
        properties: latest.payload.properties.map((p) => ({
          propertyCode: p.property_code,
          displayName: p.display_name,
          description: p.description ?? '',
          dataType: p.data_type,
          defaultValue: p.default_value != null ? String(p.default_value) : '',
          validationRules: p.validation_rules ?? {},
          isOperatorEditable: p.operator_editable,
          isRequired: p.is_required,
        })),
        transitions: latest.payload.transitions.map((t) => ({
          name: t.name,
          fromStates: t.from_states,
          toState: t.to_state,
          expiry: t.expiry ? {
            isEnabled: t.expiry.enabled,
            durationSource: t.expiry.duration_source,
            durationValue: t.expiry.duration_value ?? null,
            durationUnit: t.expiry.duration_unit ?? 'minutes',
            propertyCode: t.expiry.property_code ?? '',
            expiresTo: t.expiry.expires_to,
          } : { isEnabled: false, durationSource: '', durationValue: null, durationUnit: 'minutes', propertyCode: '', expiresTo: '' },
          inputsAtExecution: t.inputs_at_execution.map((i) => ({
            name: i.name,
            dataType: i.data_type,
            isRequired: i.required,
          })),
          launchesFormsOnExecution: t.launches_forms_on_execution.map((f) => ({
            formTemplateId: f.form_template_id,
            timing: f.timing,
            isRequired: f.required,
          })),
        })),
      },
      publishedAt: latest.published_at,
      publishedBy: latest.published_by,
      reasonForChange: latest.reason_for_change,
      eSignatureId: latest.e_signature_id,
    });
  }

  // POST /api/equipment/equipment-classes/{classId}/lifecycle-template (create new template)
  if (request.method === 'POST' && /^equipment-classes\/[^/]+\/lifecycle-template$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    // Check if template already exists
    const existing = findTemplateByClassId(classId);
    if (existing) {
      return NextResponse.json(
        { error: 'conflict', message: 'Lifecycle template already exists for this class.' },
        { status: 409 },
      );
    }
    // Create a new empty template
    const templateId = `tmpl_${classId}`;
    const now = new Date().toISOString();
    const emptyPayload = createEmptyPayload();
    const newTemplate: LifecycleTemplate = {
      id: templateId,
      equipment_class_id: classId,
      tenant_id: DUMMY_TENANT_ID,
      current_version_id: null,
      is_active: true,
      created_at: now,
      created_by: DUMMY_USER_ID,
      last_modified_at: now,
      last_modified_by: DUMMY_USER_ID,
    };
    lifecycleTemplates.set(templateId, newTemplate);
    lifecycleVersions.set(templateId, []);
    // Return camelCase response matching LifecycleClassTemplateResponse shape
    return NextResponse.json({
      id: templateId,
      templateId,
      version: '0.0',
      isActive: true,
      payload: {
        states: [],
        properties: [],
        transitions: [],
      },
      publishedAt: null,
      publishedBy: null,
      reasonForChange: null,
      eSignatureId: null,
    });
  }

  // POST /api/equipment/equipment-classes/{classId}/lifecycle-template/draft
  if (request.method === 'POST' && /^equipment-classes\/[^/]+\/lifecycle-template\/draft$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const dk = draftKey(template.id, DUMMY_USER_ID);
    let draft = lifecycleDrafts.get(dk);
    if (!draft) {
      const versions = lifecycleVersions.get(template.id) ?? [];
      const latest = versions.length > 0 ? versions[versions.length - 1] : null;
      draft = {
        id: crypto.randomUUID(),
        template_id: template.id,
        editor_user_id: DUMMY_USER_ID,
        payload: latest ? structuredClone(latest.payload) : createEmptyPayload(),
        last_saved_at: new Date().toISOString(),
      };
      lifecycleDrafts.set(dk, draft);
    }
    const versions = lifecycleVersions.get(template.id) ?? [];
    const basedOnVersionNumber = versions.length > 0 ? versions[versions.length - 1].version_number : 0;
    // Return camelCase response
    return NextResponse.json({
      id: draft.id,
      templateId: draft.template_id,
      editorUserId: draft.editor_user_id,
      payload: {
        states: draft.payload.states.map((s) => ({
          stateCode: s.state_code,
          displayName: s.display_name,
          description: '',
          isInitial: s.is_initial,
        })),
        properties: draft.payload.properties.map((p) => ({
          propertyCode: p.property_code,
          displayName: p.display_name,
          description: p.description ?? '',
          dataType: p.data_type,
          defaultValue: p.default_value != null ? String(p.default_value) : '',
          validationRules: p.validation_rules ?? {},
          isOperatorEditable: p.operator_editable,
          isRequired: p.is_required,
        })),
        transitions: draft.payload.transitions.map((t) => ({
          name: t.name,
          fromStates: t.from_states,
          toState: t.to_state,
          expiry: t.expiry ? {
            isEnabled: t.expiry.enabled,
            durationSource: t.expiry.duration_source,
            durationValue: t.expiry.duration_value ?? null,
            durationUnit: t.expiry.duration_unit ?? 'minutes',
            propertyCode: t.expiry.property_code ?? '',
            expiresTo: t.expiry.expires_to,
          } : { isEnabled: false, durationSource: '', durationValue: null, durationUnit: 'minutes', propertyCode: '', expiresTo: '' },
          inputsAtExecution: t.inputs_at_execution.map((i) => ({
            name: i.name,
            dataType: i.data_type,
            isRequired: i.required,
          })),
          launchesFormsOnExecution: t.launches_forms_on_execution.map((f) => ({
            formTemplateId: f.form_template_id,
            timing: f.timing,
            isRequired: f.required,
          })),
        })),
      },
      lastSavedAt: draft.last_saved_at,
      basedOnVersionNumber,
    });
  }

  // PUT /api/equipment/equipment-classes/{classId}/lifecycle-template/draft (save)
  if (request.method === 'PUT' && /^equipment-classes\/[^/]+\/lifecycle-template\/draft$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const dk = draftKey(template.id, DUMMY_USER_ID);
    const draft = lifecycleDrafts.get(dk);
    if (!draft) {
      return NextResponse.json(
        { error: 'not_found', message: 'No draft found. Create one first.' },
        { status: 404 },
      );
    }
    const body = await request.json();
    const camelPayload = body.payload;
    // Convert camelCase payload to snake_case for internal storage
    draft.payload = {
      states: (camelPayload.states || []).map((s: { stateCode: string; displayName: string; description?: string; isInitial: boolean }) => ({
        state_code: s.stateCode,
        display_name: s.displayName,
        is_initial: s.isInitial,
      })),
      properties: (camelPayload.properties || []).map((p: { propertyCode: string; displayName: string; description?: string; dataType: string; isOperatorEditable: boolean; defaultValue?: string; validationRules?: Record<string, string>; isRequired: boolean }) => ({
        property_code: p.propertyCode,
        display_name: p.displayName,
        description: p.description || null,
        data_type: p.dataType,
        is_required: p.isRequired,
        operator_editable: p.isOperatorEditable,
        default_value: p.defaultValue || null,
        validation_rules: Object.keys(p.validationRules || {}).length > 0 ? p.validationRules : null,
      })),
      transitions: (camelPayload.transitions || []).map((t: { name: string; fromStates: string[]; toState: string; expiry?: { isEnabled: boolean; durationSource: string; durationValue: number | null; durationUnit: string; propertyCode: string; expiresTo: string }; inputsAtExecution?: { name: string; dataType: string; isRequired: boolean }[]; launchesFormsOnExecution?: { formTemplateId: string; timing: string; isRequired: boolean }[] }) => ({
        name: t.name,
        from_states: t.fromStates,
        to_state: t.toState,
        expiry: t.expiry?.isEnabled ? {
          enabled: true,
          duration_source: t.expiry.durationSource,
          duration_value: t.expiry.durationValue ?? null,
          duration_unit: t.expiry.durationUnit || 'minutes',
          property_code: t.expiry.propertyCode || null,
          expires_to: t.expiry.expiresTo,
        } : null,
        inputs_at_execution: (t.inputsAtExecution || []).map((i: { name: string; dataType: string; isRequired: boolean }) => ({
          name: i.name,
          data_type: i.dataType,
          required: i.isRequired,
        })),
        launches_forms_on_execution: (t.launchesFormsOnExecution || []).map((f: { formTemplateId: string; timing: string; isRequired: boolean }) => ({
          form_template_id: f.formTemplateId,
          timing: f.timing,
          required: f.isRequired,
        })),
      })),
    };
    draft.last_saved_at = new Date().toISOString();
    return NextResponse.json({ lastSavedAt: draft.last_saved_at });
  }

  // DELETE /api/equipment/equipment-classes/{classId}/lifecycle-template/draft (discard)
  if (request.method === 'DELETE' && /^equipment-classes\/[^/]+\/lifecycle-template\/draft$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const dk = draftKey(template.id, DUMMY_USER_ID);
    lifecycleDrafts.delete(dk);
    return new NextResponse(null, { status: 204 });
  }

  // POST /api/equipment/equipment-classes/{classId}/lifecycle-template/archive
  if (request.method === 'POST' && /^equipment-classes\/[^/]+\/lifecycle-template\/archive$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const body = await request.json();
    if (!body.reasonForChange?.trim()) {
      return NextResponse.json(
        { error: 'validation', message: 'reasonForChange is required.' },
        { status: 400 },
      );
    }
    template.is_active = false;
    template.last_modified_at = new Date().toISOString();
    return NextResponse.json({ isActive: false });
  }

  // POST /api/equipment/equipment-classes/{classId}/lifecycle-template/reactivate
  if (request.method === 'POST' && /^equipment-classes\/[^/]+\/lifecycle-template\/reactivate$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const body = await request.json();
    if (!body.reasonForChange?.trim()) {
      return NextResponse.json(
        { error: 'validation', message: 'reasonForChange is required.' },
        { status: 400 },
      );
    }
    template.is_active = true;
    template.last_modified_at = new Date().toISOString();
    return NextResponse.json({ isActive: true });
  }

  // GET /api/equipment/equipment-classes/{classId}/lifecycle-template/versions (paginated list)
  if (request.method === 'GET' && /^equipment-classes\/[^/]+\/lifecycle-template\/versions$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const versions = lifecycleVersions.get(template.id) ?? [];
    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
    const size = Math.max(1, Math.min(100, parseInt(url.searchParams.get('size') ?? '20', 10)));
    const versionSearch = url.searchParams.get('versionSearch')?.trim() ?? '';
    const reasonSearch = url.searchParams.get('reasonSearch')?.trim().toLowerCase() ?? '';
    // Apply filters
    let filtered = versions;
    if (versionSearch) {
      filtered = filtered.filter((v) => `${v.version_number}.0`.includes(versionSearch));
    }
    if (reasonSearch) {
      filtered = filtered.filter((v) => v.reason_for_change.toLowerCase().includes(reasonSearch));
    }
    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    // Return newest-first
    const sorted = [...filtered].sort((a, b) => b.version_number - a.version_number);
    const start = (page - 1) * size;
    const pageItems = sorted.slice(start, start + size);
    const content = pageItems.map((v) => ({
      id: v.id,
      version: `${v.version_number}.0`,
      publishedAt: v.published_at,
      publishedBy: v.published_by,
      reasonForChange: v.reason_for_change,
    }));
    return NextResponse.json({ content, page, size, totalElements, totalPages });
  }

  // GET /api/equipment/equipment-classes/{classId}/lifecycle-template/versions/{version} (single version)
  if (request.method === 'GET' && /^equipment-classes\/[^/]+\/lifecycle-template\/versions\/[^/]+$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const versionParam = decodeURIComponent(path[4]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const versions = lifecycleVersions.get(template.id) ?? [];
    // Match by UUID (version_id) or by version_number
    const versionNum = parseInt(versionParam, 10);
    const version = versions.find((v) =>
      v.id === versionParam || (!isNaN(versionNum) && v.version_number === versionNum),
    );
    if (!version) {
      return NextResponse.json(
        { error: 'not_found', message: `Version "${versionParam}" not found.` },
        { status: 404 },
      );
    }
    return NextResponse.json({
      id: version.id,
      templateId: version.template_id,
      version: `${version.version_number}.0`,
      payload: {
        states: version.payload.states.map((s) => ({
          stateCode: s.state_code,
          displayName: s.display_name,
          description: '',
          isInitial: s.is_initial,
        })),
        properties: version.payload.properties.map((p) => ({
          propertyCode: p.property_code,
          displayName: p.display_name,
          description: p.description ?? '',
          dataType: p.data_type,
          defaultValue: p.default_value != null ? String(p.default_value) : '',
          validationRules: p.validation_rules ?? {},
          isOperatorEditable: p.operator_editable,
          isRequired: p.is_required,
        })),
        transitions: version.payload.transitions.map((t) => ({
          name: t.name,
          fromStates: t.from_states,
          toState: t.to_state,
          expiry: t.expiry ? {
            isEnabled: t.expiry.enabled,
            durationSource: t.expiry.duration_source,
            durationValue: t.expiry.duration_value ?? null,
            durationUnit: t.expiry.duration_unit ?? 'minutes',
            propertyCode: t.expiry.property_code ?? '',
            expiresTo: t.expiry.expires_to,
          } : { isEnabled: false, durationSource: '', durationValue: null, durationUnit: 'minutes', propertyCode: '', expiresTo: '' },
          inputsAtExecution: t.inputs_at_execution.map((i) => ({
            name: i.name,
            dataType: i.data_type,
            isRequired: i.required,
          })),
          launchesFormsOnExecution: t.launches_forms_on_execution.map((f) => ({
            formTemplateId: f.form_template_id,
            timing: f.timing,
            isRequired: f.required,
          })),
        })),
      },
      publishedAt: version.published_at,
      publishedBy: version.published_by,
      reasonForChange: version.reason_for_change,
      eSignatureId: version.e_signature_id,
    });
  }

  // POST /api/equipment/equipment-classes/{classId}/lifecycle-template/publish
  if (request.method === 'POST' && /^equipment-classes\/[^/]+\/lifecycle-template\/publish$/.test(joined)) {
    const classId = decodeURIComponent(path[1]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const body = await request.json();
    if (!body.reasonForChange?.trim()) {
      return NextResponse.json(
        { error: 'validation', message: 'reasonForChange is required.' },
        { status: 400 },
      );
    }
    // Publish: promote draft to a new version
    const dk = draftKey(template.id, DUMMY_USER_ID);
    const draft = lifecycleDrafts.get(dk);
    const versions = lifecycleVersions.get(template.id) ?? [];
    const versionNumber = versions.length + 1;
    const now = new Date().toISOString();
    const version: LifecycleTemplateVersion = {
      id: crypto.randomUUID(),
      template_id: template.id,
      version_number: versionNumber,
      payload: draft ? structuredClone(draft.payload) : createEmptyPayload(),
      published_at: now,
      published_by: DUMMY_USER_ID,
      reason_for_change: body.reasonForChange,
      e_signature_id: body.eSignatureId ?? crypto.randomUUID(),
    };
    versions.push(version);
    lifecycleVersions.set(template.id, versions);
    template.current_version_id = version.id;
    template.last_modified_at = now;
    template.last_modified_by = DUMMY_USER_ID;
    lifecycleDrafts.delete(dk);
    return NextResponse.json({ versionNumber, publishedAt: now }, { status: 201 });
  }

  // ── Lifecycle template routes ───────────────────────────────────────────

  // GET /api/equipment/lifecycle-templates/by-class/{classId}
  if (request.method === 'GET' && joined.startsWith('lifecycle-templates/by-class/')) {
    const classId = decodeURIComponent(path[2]);
    const template = findTemplateByClassId(classId);
    if (!template) {
      return NextResponse.json(
        { error: 'not_found', message: 'No lifecycle template for this class.' },
        { status: 404 },
      );
    }
    const versions = lifecycleVersions.get(template.id) ?? [];
    const currentVersion = versions.find((v) => v.id === template.current_version_id) ?? null;
    const result: LifecycleTemplateWithVersion = { ...template, current_version: currentVersion };
    return NextResponse.json(result);
  }

  // POST /api/equipment/lifecycle-templates (create template for class)
  if (request.method === 'POST' && joined === 'lifecycle-templates') {
    const body = await request.json();
    const classId = body.equipment_class_id as string;
    if (findTemplateByClassId(classId)) {
      return NextResponse.json(
        { error: 'conflict', message: 'A lifecycle template already exists for this equipment class.' },
        { status: 409 },
      );
    }
    const now = new Date().toISOString();
    const template: LifecycleTemplate = {
      id: crypto.randomUUID(),
      tenant_id: DUMMY_TENANT_ID,
      equipment_class_id: classId,
      current_version_id: null,
      is_active: true,
      created_at: now,
      created_by: DUMMY_USER_ID,
      last_modified_at: now,
      last_modified_by: DUMMY_USER_ID,
    };
    lifecycleTemplates.set(template.id, template);
    lifecycleVersions.set(template.id, []);
    return NextResponse.json(template, { status: 201 });
  }

  // POST /api/equipment/lifecycle-templates/{id}/draft (create-or-get)
  if (request.method === 'POST' && /^lifecycle-templates\/[^/]+\/draft$/.test(joined)) {
    const templateId = decodeURIComponent(path[1]);
    const template = lifecycleTemplates.get(templateId);
    if (!template) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    const dk = draftKey(templateId, DUMMY_USER_ID);
    let draft = lifecycleDrafts.get(dk);
    if (!draft) {
      const versions = lifecycleVersions.get(templateId) ?? [];
      const latest = versions.length > 0 ? versions[versions.length - 1] : null;
      draft = {
        id: crypto.randomUUID(),
        template_id: templateId,
        editor_user_id: DUMMY_USER_ID,
        payload: latest ? structuredClone(latest.payload) : createEmptyPayload(),
        last_saved_at: new Date().toISOString(),
      };
      lifecycleDrafts.set(dk, draft);
    }
    return NextResponse.json(draft);
  }

  // PUT /api/equipment/lifecycle-templates/{id}/draft (save)
  if (request.method === 'PUT' && /^lifecycle-templates\/[^/]+\/draft$/.test(joined)) {
    const templateId = decodeURIComponent(path[1]);
    const dk = draftKey(templateId, DUMMY_USER_ID);
    const draft = lifecycleDrafts.get(dk);
    if (!draft) {
      return NextResponse.json({ error: 'not_found', message: 'No draft found.' }, { status: 404 });
    }
    const body = await request.json();
    draft.payload = body.payload as LifecycleTemplatePayload;
    draft.last_saved_at = new Date().toISOString();
    return NextResponse.json(draft);
  }

  // GET /api/equipment/lifecycle-templates/{id}/draft
  if (request.method === 'GET' && /^lifecycle-templates\/[^/]+\/draft$/.test(joined)) {
    const templateId = decodeURIComponent(path[1]);
    const dk = draftKey(templateId, DUMMY_USER_ID);
    const draft = lifecycleDrafts.get(dk);
    if (!draft) {
      return NextResponse.json({ error: 'not_found', message: 'No draft found.' }, { status: 404 });
    }
    return NextResponse.json(draft);
  }

  // DELETE /api/equipment/lifecycle-templates/{id}/draft (discard)
  if (request.method === 'DELETE' && /^lifecycle-templates\/[^/]+\/draft$/.test(joined)) {
    const templateId = decodeURIComponent(path[1]);
    const dk = draftKey(templateId, DUMMY_USER_ID);
    lifecycleDrafts.delete(dk);
    return new NextResponse(null, { status: 204 });
  }

  // POST /api/equipment/lifecycle-templates/{id}/publish
  if (request.method === 'POST' && /^lifecycle-templates\/[^/]+\/publish$/.test(joined)) {
    const templateId = decodeURIComponent(path[1]);
    const template = lifecycleTemplates.get(templateId);
    if (!template) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    const dk = draftKey(templateId, DUMMY_USER_ID);
    const draft = lifecycleDrafts.get(dk);
    if (!draft) {
      return NextResponse.json({ error: 'not_found', message: 'No draft to publish.' }, { status: 404 });
    }
    const body = await request.json();
    if (!body.reason_for_change?.trim()) {
      return NextResponse.json(
        { error: 'validation', message: 'reason_for_change is required.' },
        { status: 400 },
      );
    }
    const versions = lifecycleVersions.get(templateId) ?? [];
    const versionNumber = versions.length + 1;
    const now = new Date().toISOString();
    const version: LifecycleTemplateVersion = {
      id: crypto.randomUUID(),
      template_id: templateId,
      version_number: versionNumber,
      payload: structuredClone(draft.payload),
      published_at: now,
      published_by: DUMMY_USER_ID,
      reason_for_change: body.reason_for_change,
      e_signature_id: body.e_signature_id ?? crypto.randomUUID(),
    };
    versions.push(version);
    lifecycleVersions.set(templateId, versions);
    template.current_version_id = version.id;
    template.last_modified_at = now;
    template.last_modified_by = DUMMY_USER_ID;
    lifecycleDrafts.delete(dk);
    return NextResponse.json(version, { status: 201 });
  }

  // GET /api/equipment/lifecycle-templates/{id}/versions/{number}
  if (request.method === 'GET' && /^lifecycle-templates\/[^/]+\/versions\/\d+$/.test(joined)) {
    const templateId = decodeURIComponent(path[1]);
    const versionNum = parseInt(path[3], 10);
    const versions = lifecycleVersions.get(templateId) ?? [];
    const version = versions.find((v) => v.version_number === versionNum);
    if (!version) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    return NextResponse.json(version);
  }

  // POST /api/equipment/lifecycle-templates/{id}/archive
  if (request.method === 'POST' && /^lifecycle-templates\/[^/]+\/archive$/.test(joined)) {
    const templateId = decodeURIComponent(path[1]);
    const template = lifecycleTemplates.get(templateId);
    if (!template) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    if (!template.is_active) {
      return NextResponse.json({ message: 'Template is already archived.' });
    }
    const body = await request.json();
    if (!body.reason_for_change?.trim()) {
      return NextResponse.json(
        { error: 'validation', message: 'reason_for_change is required.' },
        { status: 400 },
      );
    }
    template.is_active = false;
    template.last_modified_at = new Date().toISOString();
    return NextResponse.json(template);
  }

  // POST /api/equipment/lifecycle-templates/{id}/reactivate
  if (request.method === 'POST' && /^lifecycle-templates\/[^/]+\/reactivate$/.test(joined)) {
    const templateId = decodeURIComponent(path[1]);
    const template = lifecycleTemplates.get(templateId);
    if (!template) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    if (template.is_active) {
      return NextResponse.json({ message: 'Template is already active.' });
    }
    const body = await request.json();
    if (!body.reason_for_change?.trim()) {
      return NextResponse.json(
        { error: 'validation', message: 'reason_for_change is required.' },
        { status: 400 },
      );
    }
    template.is_active = true;
    template.last_modified_at = new Date().toISOString();
    return NextResponse.json(template);
  }

  return NextResponse.json(
    { error: 'not_found', message: 'Route not found in dummy handler.' },
    { status: 404 },
  );
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
