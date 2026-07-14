// =============================================================================
// Auth Types — aligned with RBAC Framework v2.0
// =============================================================================

/** MVP roles as defined in RBAC Framework v2.0 Part 1 */
export enum Role {
  SUPER_ADMIN = 'ROLE_SUPER_ADMIN',
  ADMIN = 'ROLE_ADMIN',
  AUTHOR = 'ROLE_AUTHOR',
  USER = 'ROLE_USER',
  REVIEWER = 'ROLE_REVIEWER',
  QUALITY_ASSURANCE = 'ROLE_QUALITY_ASSURANCE',
}

/** Human-readable role labels (for UI display) */
export const ROLE_LABELS: Record<Role, string> = {
  [Role.SUPER_ADMIN]: 'Super Admin',
  [Role.ADMIN]: 'Admin',
  [Role.AUTHOR]: 'Author',
  [Role.USER]: 'User',
  [Role.REVIEWER]: 'Reviewer',
  [Role.QUALITY_ASSURANCE]: 'QA',
};

export interface Tenant {
  id: string;
  name: string;
}

export interface UserTenantAssignment {
  tenant: Tenant;
  roles: Role[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  tenants: UserTenantAssignment[];
}

export interface AuthState {
  user: User | null;
  currentTenant: Tenant | null;
  currentRoles: Role[];
  isAuthenticated: boolean;
  isLoading: boolean;
}

// =============================================================================
// Identity Service API response types
// =============================================================================

export interface IdentityPermission {
  id: string;
  module: string;
  feature: string;
  action: string;
  code: string;
  description: string;
}

export interface IdentityRole {
  id: string;
  code: string;
  name: string;
  description: string;
  permissions: IdentityPermission[];
}

export interface IdentityTenantAssociation {
  tenantCode: string;
  tenantName: string;
  role: string;
  isPrimary: boolean;
}

export interface IdentityUserResponse {
  id: string;
  externalSubjectId: string;
  username: string;
  email: string;
  displayName: string;
  status: string;
  isLocked: boolean;
  mfaEnabled: boolean;
  roles: IdentityRole[];
  tenantAssociations: IdentityTenantAssociation[];
}
