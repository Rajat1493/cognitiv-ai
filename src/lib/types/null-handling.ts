export const NULL_HANDLING_MODES = [
  'APPLY_NULL',
  'PRESERVE_PRIOR',
  'TREAT_NULL_AS_DEFAULT',
  'APPLY_EXPLICIT_NULL_PRESERVE_OMITTED',
] as const;
export type NullHandlingMode = (typeof NULL_HANDLING_MODES)[number];

export const NULL_HANDLING_SOURCE_SYSTEMS = [
  'SAP_S4HANA',
  'ORACLE_FUSION',
  'DYNAMICS_365',
  'INFOR',
  'NETSUITE',
  'ODOO',
  'PLATFORM',
] as const;
export type NullHandlingSourceSystem = (typeof NULL_HANDLING_SOURCE_SYSTEMS)[number];

export interface NullHandlingResponse {
  id: string;
  tenantId: string;
  siteId: string;
  sourceSystem: NullHandlingSourceSystem;
  fieldName: string;
  mode: NullHandlingMode;
  defaultValue?: string;
  isPlatformSeeded: boolean;
  isDeprecatedField: boolean;
  reasonForChange?: string;
  esignatureId?: string;
  signatureMeaning?: string;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface UpsertNullHandlingRequest {
  tenantId: string;
  siteId: string;
  sourceSystem: NullHandlingSourceSystem;
  fieldName: string;
  mode: NullHandlingMode;
  defaultValue?: string;
  reasonForChange: string;
  esignatureId?: string;
  signatureMeaning?: string;
}

export interface UpdateNullHandlingRequest {
  mode: NullHandlingMode;
  tenantId: string;
  siteId: string;
  defaultValue?: string;
  reasonForChange: string;
  esignatureId?: string;
  signatureMeaning?: string;
}

export interface DeleteNullHandlingRequest {
  tenantId: string;
  signature: {
    reasonForChange: string;
    esignatureId?: string;
    signatureMeaning?: string;
  };
}
