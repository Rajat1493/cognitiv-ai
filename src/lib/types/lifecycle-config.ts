export interface MaterialLifecycleConfigResponse {
  id: string;
  tenantId: string;
  siteId: string;
  erpStateChain: string[];
  appStateChain: string[];
  erpAutoAdvance: boolean;
  erpAutoAdvancesRequiresEsig: boolean;
  platformAutoAdvance: boolean;
  platformAutoAdvancesRequiresEsig: boolean;
  pendingApprovalApproverRoles: string[];
  erpRollingDraftThreshold?: number;
  erpSigningAccountId?: string;
  platformSigningAccountId?: string;
  isArchived: boolean;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface LifecycleConfigPayload {
  erpStateChain: string[];
  appStateChain: string[];
  erpAutoAdvance: boolean;
  erpAutoAdvancesRequiresEsig: boolean;
  platformAutoAdvance: boolean;
  platformAutoAdvancesRequiresEsig: boolean;
  erpRollingDraftThreshold?: number;
  erpSigningAccountId?: string;
  platformSigningAccountId?: string;
  pendingApprovalApproverRoles?: string[];
}

export interface UpdateLifecycleConfigRequest {
  lifecycleConfig: LifecycleConfigPayload;
  reasonForChange: string;
  esignatureId?: string;
  signatureMeaning?: string;
}

export interface AddSiteLifecycleConfigRequest {
  tenantId: string;
  siteId: string;
  lifecycleConfig: LifecycleConfigPayload;
  reasonForChange: string;
  esignatureId?: string;
  signatureMeaning?: string;
}

export interface MaterialLifecycleStateRoleResponse {
  id: string;
  lifecycleConfigId: string;
  state: string;
  role: string;
  createdBy: string;
  createdAt: string;
}

export interface UpsertStateRoleRequest {
  state: string;
  role: string;
}
