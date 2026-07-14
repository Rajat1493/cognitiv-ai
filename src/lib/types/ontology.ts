export interface SigningAccountResponse {
  id: string;
  tenantId: string;
  accountName: string;
  purpose: string;
  description?: string;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface CreateSigningAccountRequest {
  tenantId: string;
  accountName: string;
  purpose: string;
  description?: string;
}

export interface DeactivateSigningAccountRequest {
  reason: string;
  esignatureId?: string;
  signatureMeaning?: string;
}

export interface OntologyUomResponse {
  code: string;
  displayLabel: string;
  dimensionCategory: string;
  isActive: boolean;
  createdAt?: string;
  createdBy?: string;
}

export interface OntologyLifecycleStateResponse {
  code: string;
  displayLabel: string;
  isTerminal: boolean;
  isActive: boolean;
  createdAt?: string;
  createdBy?: string;
}
