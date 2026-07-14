export interface TenantUomResponse {
  id: string;
  tenantId: string;
  siteId: string;
  code: string;
  displayLabel: string;
  description: string;
  dimensionCategory: string;
  isActive: boolean;
  isSystemGenerated: boolean;
  reasonForChange?: string;
  esignatureId?: string;
  signatureMeaning?: string;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface CreateTenantUomRequest {
  tenantId: string;
  siteId: string;
  code: string;
  displayLabel: string;
  description: string;
  dimensionCategory: string;
  signature: UomGxpSignature;
}

export interface DeprecateTenantUomRequest {
  tenantId: string;
  siteId?: string;
  signature: UomGxpSignature;
}

export interface ListUomParams {
  tenantId: string;
  siteId: string;
  activeOnly?: boolean;
  dimensionCategory?: string;
  searchText?: string;
}

export interface UomConversionResponse {
  id: string;
  tenantId: string;
  siteId: string;
  fromUom: string;
  toUom: string;
  domain: string;
  factor: number;
  isSystemGenerated: boolean;
  isDeleted: boolean;
  reasonForChange?: string;
  esignatureId?: string;
  signatureMeaning?: string;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface CreateUomConversionRequest {
  tenantId: string;
  siteId: string;
  fromUom: string;
  toUom: string;
  domain: string;
  factor: number;
  signature: UomGxpSignature;
}

export interface ArchiveUomConversionRequest {
  tenantId: string;
  signature: UomGxpSignature;
}

export interface UomGxpSignature {
  reasonForChange: string;
  esignatureId?: string;
  signatureMeaning?: string;
}
