'use client';

import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AuthState,
  IdentityRole,
  IdentityTenantAssociation,
  IdentityUserResponse,
  Tenant,
  User,
  UserTenantAssignment,
} from './types';
import { Role } from './types';

// =============================================================================
// Context shape
// =============================================================================

export interface AuthContextValue extends AuthState {
  logout: () => void;
  switchTenant: (tenantId: string) => void;
}

const DEFAULT_VALUE: AuthContextValue = {
  user: null,
  currentTenant: null,
  currentRoles: [],
  isAuthenticated: false,
  isLoading: true,
  logout: () => {},
  switchTenant: () => {},
};

export const AuthContext = createContext<AuthContextValue>(DEFAULT_VALUE);

// =============================================================================
// Role mapping: identity service role codes → our Role enum
// =============================================================================

const ROLE_CODE_MAP: Record<string, Role> = {
  SUPER_ADMIN: Role.SUPER_ADMIN,
  ADMIN: Role.ADMIN,
  AUTHOR: Role.AUTHOR,
  USER: Role.USER,
  REVIEWER: Role.REVIEWER,
  QUALITY_ASSURANCE: Role.QUALITY_ASSURANCE,
  QA: Role.QUALITY_ASSURANCE,
};

function mapRoleCode(code: string): Role | null {
  return ROLE_CODE_MAP[code] ?? null;
}

// =============================================================================
// Map identity service response → our User model
// Roles and tenantAssociations are parallel arrays (same index = same pair).
// =============================================================================

function mapIdentityToUser(
  identity: IdentityUserResponse,
  avatarUrl?: string,
): { user: User; primaryTenantId: string | null } {
  const tenantAssignments: UserTenantAssignment[] = identity.tenantAssociations.map(
    (ta: IdentityTenantAssociation, index: number) => {
      const tenant: Tenant = { id: ta.tenantCode, name: ta.tenantName };

      // Get the role from the parallel roles array at the same index
      const identityRole: IdentityRole | undefined = identity.roles[index];
      const mappedRoles: Role[] = [];
      if (identityRole) {
        const mapped = mapRoleCode(identityRole.code);
        if (mapped) mappedRoles.push(mapped);
      }

      return { tenant, roles: mappedRoles };
    },
  );

  // Find the primary tenant
  const primaryIndex = identity.tenantAssociations.findIndex((ta) => ta.isPrimary);
  const primaryTenantId =
    primaryIndex >= 0
      ? identity.tenantAssociations[primaryIndex].tenantCode
      : tenantAssignments.length > 0
        ? tenantAssignments[0].tenant.id
        : null;

  return {
    user: {
      id: identity.id,
      name: identity.displayName,
      email: identity.email,
      avatarUrl,
      tenants: tenantAssignments,
    },
    primaryTenantId,
  };
}

// =============================================================================
// Auth state initialization — extracted for independent testability
// =============================================================================

async function fetchAuthState(
  applyUserAndTenant: (user: User, tenantId: string | null) => void,
  setIsLoading: (value: boolean) => void,
): Promise<void> {
  try {
    // Step 1: Check for Auth0 session
    const profileRes = await fetch('/auth/profile');
    if (!profileRes.ok) {
      setIsLoading(false);
      return;
    }

    const profile = await profileRes.json();
    if (!profile?.sub) {
      setIsLoading(false);
      return;
    }

    // Step 2: Call identity service (server-side, via our API route)
    try {
      const identityRes = await fetch('/api/auth/identity');
      if (identityRes.ok) {
        const data = await identityRes.json();
        const { user: identityUser, primaryTenantId } = mapIdentityToUser(
          data.identity,
          profile.picture,
        );
        applyUserAndTenant(identityUser, primaryTenantId);
        setIsLoading(false);
        return;
      }
    } catch {
      // Identity service not reachable — fall through to Auth0 data
    }

    // Step 3: Fallback — use Auth0 profile data with AUTHOR role
    const fallbackTenant: Tenant = { id: 'default', name: 'Default' };
    const fallbackUser: User = {
      id: profile.sub,
      name: profile.name || profile.email,
      email: profile.email,
      avatarUrl: profile.picture,
      tenants: [{ tenant: fallbackTenant, roles: [Role.AUTHOR] }],
    };
    applyUserAndTenant(fallbackUser, 'default');
    setIsLoading(false);
  } catch {
    // No session at all
    setIsLoading(false);
  }
}

// =============================================================================
// Provider
// =============================================================================

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null);
  const [currentRoles, setCurrentRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Resolve roles for a user + tenant combo
  const resolveRoles = useCallback((u: User, tenantId: string): Role[] => {
    const assignment = u.tenants.find((t) => t.tenant.id === tenantId);
    return assignment?.roles ?? [];
  }, []);

  // Resolve tenant object for a user + tenantId
  const resolveTenant = useCallback((u: User, tenantId: string): Tenant | null => {
    const assignment = u.tenants.find((t) => t.tenant.id === tenantId);
    return assignment?.tenant ?? null;
  }, []);

  // Apply user + tenant to state
  const applyUserAndTenant = useCallback(
    (u: User, tenantId: string | null) => {
      setUser(u);
      if (tenantId) {
        setCurrentTenant(resolveTenant(u, tenantId));
        setCurrentRoles(resolveRoles(u, tenantId));
      }
    },
    [resolveRoles, resolveTenant],
  );

  // Initialize: Auth0 profile → identity service → fallback to Auth0 data
  useEffect(() => {
    fetchAuthState(applyUserAndTenant, setIsLoading);
  }, [applyUserAndTenant]);

  const logout = useCallback(() => {
    setUser(null);
    setCurrentTenant(null);
    setCurrentRoles([]);
    // Redirect to Auth0 SDK logout (clears session cookie + Auth0 session)
    window.location.href = '/auth/logout';
  }, []);

  const switchTenant = useCallback(
    (tenantId: string) => {
      if (!user) return;
      setCurrentTenant(resolveTenant(user, tenantId));
      setCurrentRoles(resolveRoles(user, tenantId));
    },
    [user, resolveRoles, resolveTenant],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      currentTenant,
      currentRoles,
      isAuthenticated: user !== null,
      isLoading,
      logout,
      switchTenant,
    }),
    [user, currentTenant, currentRoles, isLoading, logout, switchTenant],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
