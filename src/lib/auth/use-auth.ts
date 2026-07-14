'use client';

import { useContext } from 'react';
import { AuthContext, type AuthContextValue } from './auth-context';
import { Role } from './types';

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/** Check if the current user has at least one of the specified roles.
 *  SUPER_ADMIN bypasses all role checks. */
export function useHasRole(...roles: Role[]): boolean {
  const { currentRoles } = useAuth();
  if (currentRoles.includes(Role.SUPER_ADMIN)) return true;
  return roles.some((role) => currentRoles.includes(role));
}

/** Get the primary (first) role for display purposes */
export function usePrimaryRole(): Role | null {
  const { currentRoles } = useAuth();
  return currentRoles[0] ?? null;
}
