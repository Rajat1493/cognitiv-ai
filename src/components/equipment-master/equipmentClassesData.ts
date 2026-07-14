export type CriticalityClass = 'CRITICAL' | 'NON_CRITICAL';

export interface CustomProperty {
  name: string;
  description: string;
  dataType: string;
  defaultValue: string;
}

export interface EquipmentClassDefinition {
  id: string;
  name: string;
  description: string;
  tenantId: string;
  siteId: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  classCode: string;
  domainFlagDefaults: string[];
  calibrationIntervalDaysDefault: number | null;
  pmIntervalDaysDefault: number | null;
  requalificationIntervalDaysDefault: number | null;
  criticalityDefault: string;
  gxpDefault: string | null;
  customProperties: CustomProperty[] | null;
  isActive: boolean;
  isSystemClass: boolean;
  isCatchAll: boolean;
  instanceCount: number;
  version: string;
  lifecycleTemplateStatus: string | null;
  message: string | null;
}

export interface CreateEquipmentClassRequest {
  name: string;
  description: string;
  classCode: string;
  domainFlagDefaults: string[];
  calibrationIntervalDaysDefault: number | null;
  pmIntervalDaysDefault: number | null;
  requalificationIntervalDaysDefault: number | null;
  criticalityDefault: string;
  gxpDefault: string | null;
  customProperties: CustomProperty[] | null;
}

export const EQUIPMENT_CLASSES: EquipmentClassDefinition[] = [
  {
    id: '10000000-0000-0000-0000-000000000001',
    name: 'Reactor or Vessel',
    description: 'System-defined class for reactors and vessels.',
    tenantId: '00000000-0000-0000-0000-000000000001',
    siteId: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T11:44:36.822967Z',
    createdBy: '00000000-0000-0000-0000-000000000000',
    updatedAt: '2026-04-27T11:44:36.822967Z',
    updatedBy: '00000000-0000-0000-0000-000000000000',
    version: '1.0',
    classCode: 'reactor',
    domainFlagDefaults: ['GMP', 'MES', 'CMMS'],
    calibrationIntervalDaysDefault: null,
    pmIntervalDaysDefault: 180,
    requalificationIntervalDaysDefault: 365,
    criticalityDefault: 'CRITICAL',
    gxpDefault: 'GMP',
    isSystemClass: true,
    isActive: true,
    isCatchAll: false,
    customProperties: null,
    instanceCount: 0,
    lifecycleTemplateStatus: null,
    message: null,
  },
  {
    id: '10000000-0000-0000-0000-000000000003',
    name: 'Autoclave or Steriliser',
    description: 'System-defined class for autoclaves and sterilisers.',
    tenantId: '00000000-0000-0000-0000-000000000001',
    siteId: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T11:44:36.822967Z',
    createdBy: '00000000-0000-0000-0000-000000000000',
    updatedAt: '2026-04-27T11:44:36.822967Z',
    updatedBy: '00000000-0000-0000-0000-000000000000',
    version: '1.0',
    classCode: 'autoclave',
    domainFlagDefaults: ['MES', 'CMMS', 'GMP'],
    calibrationIntervalDaysDefault: 180,
    pmIntervalDaysDefault: 180,
    requalificationIntervalDaysDefault: 365,
    criticalityDefault: 'CRITICAL',
    gxpDefault: 'GMP',
    isSystemClass: true,
    isActive: true,
    isCatchAll: false,
    customProperties: null,
    instanceCount: 0,
    lifecycleTemplateStatus: null,
    message: null,
  },
  {
    id: '10000000-0000-0000-0000-000000000004',
    name: 'HPLC or Chromatograph',
    description: 'System-defined class for HPLC and chromatography systems.',
    tenantId: '00000000-0000-0000-0000-000000000001',
    siteId: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T11:44:36.822967Z',
    createdBy: '00000000-0000-0000-0000-000000000000',
    updatedAt: '2026-04-27T11:44:36.822967Z',
    updatedBy: '00000000-0000-0000-0000-000000000000',
    version: '1.0',
    classCode: 'hplc',
    domainFlagDefaults: ['GMP', 'LES', 'CMMS', 'LIMS'],
    calibrationIntervalDaysDefault: 180,
    pmIntervalDaysDefault: 180,
    requalificationIntervalDaysDefault: 365,
    criticalityDefault: 'CRITICAL',
    gxpDefault: 'GMP',
    isSystemClass: true,
    isActive: true,
    isCatchAll: false,
    customProperties: null,
    instanceCount: 0,
    lifecycleTemplateStatus: null,
    message: null,
  },
  {
    id: '10000000-0000-0000-0000-000000000005',
    name: 'Balance or Scale',
    description: 'System-defined class for balances and scales.',
    tenantId: '00000000-0000-0000-0000-000000000001',
    siteId: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T11:44:36.822967Z',
    createdBy: '00000000-0000-0000-0000-000000000000',
    updatedAt: '2026-04-27T11:44:36.822967Z',
    updatedBy: '00000000-0000-0000-0000-000000000000',
    version: '1.0',
    classCode: 'balance',
    domainFlagDefaults: ['LES', 'MES', 'CMMS'],
    calibrationIntervalDaysDefault: 90,
    pmIntervalDaysDefault: 365,
    requalificationIntervalDaysDefault: null,
    criticalityDefault: 'NON_CRITICAL',
    gxpDefault: null,
    isSystemClass: true,
    isActive: true,
    isCatchAll: false,
    customProperties: null,
    instanceCount: 0,
    lifecycleTemplateStatus: null,
    message: null,
  },
  {
    id: '10000000-0000-0000-0000-000000000006',
    name: 'pH Meter or Probe',
    description: 'System-defined class for pH meters and probes.',
    tenantId: '00000000-0000-0000-0000-000000000001',
    siteId: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T11:44:36.822967Z',
    createdBy: '00000000-0000-0000-0000-000000000000',
    updatedAt: '2026-04-27T11:44:36.822967Z',
    updatedBy: '00000000-0000-0000-0000-000000000000',
    version: '1.0',
    classCode: 'ph_meter',
    domainFlagDefaults: ['LES', 'MES'],
    calibrationIntervalDaysDefault: 30,
    pmIntervalDaysDefault: 365,
    requalificationIntervalDaysDefault: null,
    criticalityDefault: 'NON_CRITICAL',
    gxpDefault: null,
    isSystemClass: true,
    isActive: true,
    isCatchAll: false,
    customProperties: null,
    instanceCount: 0,
    lifecycleTemplateStatus: null,
    message: null,
  },
  {
    id: '10000000-0000-0000-0000-000000000007',
    name: 'Filler or Dispenser',
    description: 'System-defined class for fillers and dispensers.',
    tenantId: '00000000-0000-0000-0000-000000000001',
    siteId: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T11:44:36.822967Z',
    createdBy: '00000000-0000-0000-0000-000000000000',
    updatedAt: '2026-04-27T11:44:36.822967Z',
    updatedBy: '00000000-0000-0000-0000-000000000000',
    version: '1.0',
    classCode: 'filler',
    domainFlagDefaults: ['GMP', 'LES', 'MES', 'CMMS'],
    calibrationIntervalDaysDefault: 90,
    pmIntervalDaysDefault: 90,
    requalificationIntervalDaysDefault: 365,
    criticalityDefault: 'CRITICAL',
    gxpDefault: 'GMP',
    isSystemClass: true,
    isActive: true,
    isCatchAll: false,
    customProperties: null,
    instanceCount: 0,
    lifecycleTemplateStatus: null,
    message: null,
  },
  {
    id: '10000000-0000-0000-0000-000000000008',
    name: 'HVAC or Cleanroom Unit',
    description: 'System-defined class for HVAC and cleanroom units.',
    tenantId: '00000000-0000-0000-0000-000000000001',
    siteId: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T11:44:36.822967Z',
    createdBy: '00000000-0000-0000-0000-000000000000',
    updatedAt: '2026-04-27T11:44:36.822967Z',
    updatedBy: '00000000-0000-0000-0000-000000000000',
    version: '1.0',
    classCode: 'hvac',
    domainFlagDefaults: ['GMP', 'CMMS'],
    calibrationIntervalDaysDefault: null,
    pmIntervalDaysDefault: 90,
    requalificationIntervalDaysDefault: 365,
    criticalityDefault: 'CRITICAL',
    gxpDefault: 'GMP',
    isSystemClass: true,
    isActive: true,
    isCatchAll: false,
    customProperties: null,
    instanceCount: 0,
    lifecycleTemplateStatus: null,
    message: null,
  },
  {
    id: '10000000-0000-0000-0000-000000000010',
    name: 'Default',
    description: 'Catch-all class for unclassified equipment. Cannot be deactivated or renamed.',
    tenantId: '00000000-0000-0000-0000-000000000001',
    siteId: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T11:44:36.822967Z',
    createdBy: '00000000-0000-0000-0000-000000000000',
    updatedAt: '2026-04-27T11:44:36.822967Z',
    updatedBy: '00000000-0000-0000-0000-000000000000',
    version: '1.0',
    classCode: 'default',
    domainFlagDefaults: ['MES', 'CMMS'],
    calibrationIntervalDaysDefault: null,
    pmIntervalDaysDefault: null,
    requalificationIntervalDaysDefault: null,
    criticalityDefault: 'NON_CRITICAL',
    gxpDefault: null,
    isSystemClass: true,
    isActive: true,
    isCatchAll: true,
    customProperties: null,
    instanceCount: 0,
    lifecycleTemplateStatus: null,
    message: null,
  },
];
