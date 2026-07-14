export const MATERIAL_TYPES = [
  'RAW',
  'COMMODITY',
  'INGREDIENT',
  'COMPONENT',
  'SUBASSEMBLY',
  'INTERMEDIATE',
  'SEMI_FINISHED',
  'FINISHED_GOOD',
  'PACKAGING',
  'LABEL',
  'CONSUMABLE',
  'REAGENT',
  'SOLVENT',
  'PROCESSING_AID',
  'BOTANICAL',
  'GENERAL',
] as const;
export type MaterialType = (typeof MATERIAL_TYPES)[number];

export const PHYSICAL_STATES = [
  'SOLID',
  'LIQUID',
  'GAS',
  'SEMI_SOLID',
  'POWDER',
  'GRANULE',
  'PELLET',
] as const;
export type PhysicalState = (typeof PHYSICAL_STATES)[number];

export const ORIGIN_CATEGORIES = [
  'SYNTHETIC',
  'ANIMAL_DERIVED',
  'PLANT_DERIVED',
  'MICROBIAL',
  'MINERAL',
  'HUMAN_DERIVED',
] as const;
export type OriginCategory = (typeof ORIGIN_CATEGORIES)[number];

export const SOURCE_SYSTEMS = [
  'PLATFORM',
  'SAP_S4HANA',
  'ORACLE_FUSION',
  'DYNAMICS_365',
  'INFOR',
  'NETSUITE',
  'ODOO',
  'OFBIZ',
] as const;
export type SourceSystem = (typeof SOURCE_SYSTEMS)[number];

export const REGULATORY_IMPACT_CLASSES = [
  'CRITICAL',
  'MAJOR',
  'MINOR',
  'NON_REGULATED',
] as const;
export type RegulatoryImpactClass = (typeof REGULATORY_IMPACT_CLASSES)[number];

export const STABILITY_CATEGORIES = [
  'STABLE',
  'LIGHT_SENSITIVE',
  'MOISTURE_SENSITIVE',
  'OXYGEN_SENSITIVE',
  'TEMPERATURE_SENSITIVE',
  'MULTIPLE_SENSITIVITIES',
] as const;
export type StabilityCategory = (typeof STABILITY_CATEGORIES)[number];

export const TSE_BSE_RISK_TIERS = ['HIGH', 'MEDIUM', 'LOW', 'NONE'] as const;
export type TseBseRiskTier = (typeof TSE_BSE_RISK_TIERS)[number];

export const REGULATED_SUBSTANCE_FLAGS = [
  'CONTROLLED_SUBSTANCE',
  'NARCOTIC',
  'PSYCHOTROPIC',
  'RADIOACTIVE',
  'EXPLOSIVE',
  'CARCINOGEN',
  'MUTAGEN',
  'REPRODUCTIVE_TOXIN',
  'OZONE_DEPLETING',
] as const;
export type RegulatedSubstanceFlag = (typeof REGULATED_SUBSTANCE_FLAGS)[number];

export const ALLERGENS = [
  'MILK',
  'EGGS',
  'PEANUTS',
  'TREE_NUTS',
  'WHEAT',
  'SOY',
  'FISH',
  'SHELLFISH',
  'SESAME',
  'CELERY',
  'MUSTARD',
  'SULPHITES',
  'LUPIN',
  'MOLLUSCS',
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const VERSION_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'EFFECTIVE',
  'SUPERSEDED',
  'DISCARDED',
  'ARCHIVED',
] as const;
export type VersionStatus = (typeof VERSION_STATUSES)[number];

export interface GxpSignatureBlock {
  reasonForChange: string;
  esignatureId?: string;
  signatureMeaning?: string;
}

export interface CreateMaterialRequest {
  tenantId: string;
  siteId: string;
  materialCode: string;
  name: string;
  materialType: MaterialType;
  baseUom: string;
  physicalState?: PhysicalState;
  originCategory?: OriginCategory;
  countryOfOrigin?: string;
  sourceSystem?: SourceSystem;
  sourceKey?: string;
  identityExtended?: Record<string, unknown>;
}

/**
 * Common audit envelope. The new API requires `reasonForChange` (≥20 chars)
 * on every mutating endpoint. `eSignatureId` and `signatureMeaning` are
 * optional today (real signing service still pending — see BACKEND_GAPS.md).
 */
export interface AuditEnvelope {
  reasonForChange: string;
  eSignatureId?: string;
  signatureMeaning?: string;
}

export interface UpdateMaterialIdentityRequest extends AuditEnvelope {
  name?: string;
  materialType?: MaterialType;
  baseUom?: string;
  physicalState?: PhysicalState;
  originCategory?: OriginCategory;
  countryOfOrigin?: string;
  siteId?: string;
  sourceKey?: string;
  identityExtended?: Record<string, unknown>;
}

export type ArchiveMaterialRequest = AuditEnvelope;
export type UnarchiveMaterialRequest = AuditEnvelope;
export type CreateDraftRequest = AuditEnvelope;
export type SubmitVersionRequest = AuditEnvelope;
export type DiscardVersionRequest = AuditEnvelope;
export interface ApproveVersionRequest extends AuditEnvelope {
  note?: string;
}
export interface RequestChangesRequest extends AuditEnvelope {
  reason: string;
}

export interface UpdateMaterialMfgDraftRequest extends AuditEnvelope {
  regulatoryImpactClass?: RegulatoryImpactClass;
  batchManaged?: boolean;
  serialized?: boolean;
  shelfLifeTotalDays?: number;
  minimumRemainingShelfLifeDays?: number;
  retestIntervalDays?: number;
  storageConditions?: string;
  storageTempMinC?: number;
  storageTempMaxC?: number;
  coldChainRequired?: boolean;
  stabilityCategory?: StabilityCategory;
  hygroscopic?: boolean;
  tseBseRiskTier?: TseBseRiskTier;
  regulatedSubstanceFlags?: RegulatedSubstanceFlag[];
  regulatedSubstanceIdentifiers?: Record<string, unknown>;
  hazmatClassification?: string;
  specificationCode?: string;
  coaRequired?: boolean;
  inspectionRequiredOnReceipt?: boolean;
  allergensPresent?: Allergen[];
  extendedAttributes?: Record<string, unknown>;
}

export interface MaterialMfgVersionResponse {
  id: string;
  tenantId: string;
  materialId: string;
  materialMfgId?: string;
  versionNumber: string | number;
  versionSequence?: number;
  /** Real API field name — normalised to `status` by material-client interceptor. */
  lifecycleStatus?: VersionStatus;
  status: VersionStatus;
  previousVersionId?: string;
  supersededByVersionId?: string;
  identity?: ResolvedIdentityResponse;
  regulatoryImpactClass?: RegulatoryImpactClass;
  batchManaged?: boolean;
  serialized?: boolean;
  shelfLifeTotalDays?: number;
  minimumRemainingShelfLifeDays?: number;
  retestIntervalDays?: number;
  storageConditions?: string;
  storageTempMinC?: number;
  storageTempMaxC?: number;
  coldChainRequired?: boolean;
  stabilityCategory?: StabilityCategory;
  hygroscopic?: boolean;
  tseBseRiskTier?: TseBseRiskTier;
  regulatedSubstanceFlags?: RegulatedSubstanceFlag[];
  regulatedSubstanceIdentifiers?: Record<string, unknown>;
  hazmatClassification?: string;
  specificationCode?: string;
  coaRequired?: boolean;
  inspectionRequiredOnReceipt?: boolean;
  allergensPresent?: Allergen[];
  extendedAttributes?: Record<string, unknown>;
  draftCreatedAt?: string;
  draftCreatedBy?: string;
  submittedAt?: string;
  submittedBy?: string;
  approvedAt?: string;
  approvedBy?: string;
  approvalNote?: string;
  discardedAt?: string;
  discardedBy?: string;
  changesRequestedAt?: string;
  changesRequestedBy?: string;
  changesRequestedReason?: string;
  createdAt?: string;
  createdBy?: string;
}

export interface ResolvedIdentityResponse {
  materialCode?: string;
  name?: string;
  materialType?: MaterialType;
  baseUom?: string;
  physicalState?: PhysicalState;
  originCategory?: OriginCategory;
  countryOfOrigin?: string;
  sourceSystem?: SourceSystem;
  sourceKey?: string;
  identityExtended?: Record<string, unknown>;
}

export interface MaterialDetailResponse {
  id: string;
  tenantId: string;
  siteId: string;
  materialCode: string;
  name: string;
  materialType: MaterialType;
  baseUom: string;
  physicalState?: PhysicalState;
  originCategory?: OriginCategory;
  countryOfOrigin?: string;
  isActive: boolean;
  sourceSystem?: SourceSystem;
  sourceKey?: string;
  identityExtended: Record<string, unknown>;
  currentVersionNumber?: string;
  hasDraft: boolean;
  effectiveVersion?: MaterialMfgVersionResponse | null;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export interface MaterialSummaryResponse {
  id: string;
  tenantId: string;
  siteId: string;
  materialCode: string;
  name: string;
  materialType: MaterialType;
  baseUom: string;
  physicalState?: PhysicalState;
  originCategory?: OriginCategory;
  countryOfOrigin?: string;
  isActive: boolean;
  sourceSystem?: SourceSystem;
  currentVersionNumber?: string;
  hasDraft: boolean;
  draftVersionNumber?: string | null;
  latestVersionStatus?: VersionStatus;
  lastEditedAt?: string;
  lastEditedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type FieldMetadataType =
  | 'STRING'
  | 'ENUM'
  | 'BOOLEAN'
  | 'INTEGER'
  | 'NUMBER'
  | 'JSON'
  | 'DATETIME';

export interface FieldMetadata {
  field: string;
  label: string;
  type: FieldMetadataType;
  required: boolean;
  values?: string[] | null;
}

export interface MaterialMetaResponse {
  identityFields: FieldMetadata[];
  mfgFields: FieldMetadata[];
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  /** Real API field name (normalised to `size` by interceptor for compat). */
  pageSize: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last?: boolean;
}

export interface ListMaterialsParams {
  tenantId: string;
  siteId: string;
  materialType?: MaterialType;
  physicalState?: PhysicalState;
  originCategory?: OriginCategory;
  isActive?: boolean;
  sourceSystem?: SourceSystem;
  search?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'materialCode' | 'name';
  sortDir?: 'asc' | 'desc';
  page?: number;
  size?: number;
}

export interface FieldChange {
  fieldName: string;
  v1Value?: string;
  v2Value?: string;
}

/** Real API compare response shape from GET /mfg/versions/compare */
export interface MaterialVersionCompareResponse {
  materialId: string;
  v1Id: string;
  v1Number: number;
  v2Id: string;
  v2Number: number;
  changes: FieldChange[];
}
