import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import React from 'react';

import { AuthProvider } from '@/lib/auth/auth-context';
import { useAuth } from '@/lib/auth/use-auth';
import { Role } from '@/lib/auth/types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Test consumer that renders observable auth state as data-testid attributes */
function AuthStateDisplay() {
  const { user, currentTenant, currentRoles, isAuthenticated, isLoading } = useAuth();
  return (
    <div>
      <span data-testid="loading">{isLoading ? 'loading' : 'done'}</span>
      <span data-testid="authenticated">{isAuthenticated ? 'yes' : 'no'}</span>
      <span data-testid="user-name">{user?.name ?? 'none'}</span>
      <span data-testid="user-email">{user?.email ?? 'none'}</span>
      <span data-testid="tenant">{currentTenant?.id ?? 'none'}</span>
      <span data-testid="roles">{currentRoles.join(',')}</span>
    </div>
  );
}

function renderWithAuthProvider() {
  render(
    <AuthProvider>
      <AuthStateDisplay />
    </AuthProvider>,
  );
}

// ---------------------------------------------------------------------------
// Mock data factories
// ---------------------------------------------------------------------------

const MOCK_PROFILE = {
  sub: 'auth0|user-123',
  name: 'Alice Doe',
  email: 'alice@example.com',
  picture: 'https://example.com/avatar.png',
};

const MOCK_IDENTITY = {
  id: 'identity-1',
  displayName: 'Alice Doe',
  email: 'alice@example.com',
  roles: [{ code: 'ADMIN' }],
  tenantAssociations: [{ tenantCode: 'tenant-a', tenantName: 'Tenant A', isPrimary: true }],
};

// ---------------------------------------------------------------------------
// Test suites — each covers one fetchAuthState branch
// ---------------------------------------------------------------------------

describe('fetchAuthState via AuthProvider', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  // ─── Branch 1: No session (profile endpoint returns 401/non-ok) ───────────

  describe('when Auth0 profile returns non-ok', () => {
    it('ends with isLoading=false and unauthenticated state', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      } as Response);

      await act(async () => {
        renderWithAuthProvider();
      });

      await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('done'));
      expect(screen.getByTestId('authenticated').textContent).toBe('no');
      expect(screen.getByTestId('user-name').textContent).toBe('none');
    });
  });

  // ─── Branch 2: Profile ok but no `sub` field ─────────────────────────────

  describe('when Auth0 profile has no sub field', () => {
    it('ends with isLoading=false and unauthenticated state', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ name: 'Alice', email: 'alice@example.com' }), // no sub
      } as Response);

      await act(async () => {
        renderWithAuthProvider();
      });

      await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('done'));
      expect(screen.getByTestId('authenticated').textContent).toBe('no');
    });
  });

  // ─── Branch 3: Happy path — identity service responds ────────────────────

  describe('when profile + identity service both succeed', () => {
    it('populates user, tenant, and role from identity service response', async () => {
      global.fetch = vi.fn().mockImplementation((url: string) => {
        if (url === '/auth/profile') {
          return Promise.resolve({
            ok: true,
            json: async () => MOCK_PROFILE,
          } as Response);
        }
        if (url === '/api/auth/identity') {
          return Promise.resolve({
            ok: true,
            json: async () => ({ identity: MOCK_IDENTITY }),
          } as Response);
        }
        return Promise.reject(new Error(`Unexpected fetch: ${url}`));
      });

      await act(async () => {
        renderWithAuthProvider();
      });

      await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('done'));
      expect(screen.getByTestId('authenticated').textContent).toBe('yes');
      expect(screen.getByTestId('user-name').textContent).toBe('Alice Doe');
      expect(screen.getByTestId('user-email').textContent).toBe('alice@example.com');
      expect(screen.getByTestId('tenant').textContent).toBe('tenant-a');
      expect(screen.getByTestId('roles').textContent).toBe(Role.ADMIN);
    });
  });

  // ─── Branch 4: Fallback — identity service not reachable ─────────────────

  describe('when identity service call throws (unreachable)', () => {
    it('falls back to Auth0 profile data with ROLE_AUTHOR', async () => {
      global.fetch = vi.fn().mockImplementation((url: string) => {
        if (url === '/auth/profile') {
          return Promise.resolve({
            ok: true,
            json: async () => MOCK_PROFILE,
          } as Response);
        }
        if (url === '/api/auth/identity') {
          return Promise.reject(new Error('Network unreachable'));
        }
        return Promise.reject(new Error(`Unexpected fetch: ${url}`));
      });

      await act(async () => {
        renderWithAuthProvider();
      });

      await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('done'));
      expect(screen.getByTestId('authenticated').textContent).toBe('yes');
      expect(screen.getByTestId('user-name').textContent).toBe('Alice Doe');
      expect(screen.getByTestId('tenant').textContent).toBe('default');
      expect(screen.getByTestId('roles').textContent).toBe(Role.AUTHOR);
    });
  });

  // ─── Branch 5: Fallback — identity service returns non-ok ────────────────

  describe('when identity service returns non-ok status', () => {
    it('falls back to Auth0 profile data with ROLE_AUTHOR', async () => {
      global.fetch = vi.fn().mockImplementation((url: string) => {
        if (url === '/auth/profile') {
          return Promise.resolve({
            ok: true,
            json: async () => MOCK_PROFILE,
          } as Response);
        }
        if (url === '/api/auth/identity') {
          return Promise.resolve({
            ok: false,
            json: async () => ({}),
          } as Response);
        }
        return Promise.reject(new Error(`Unexpected fetch: ${url}`));
      });

      await act(async () => {
        renderWithAuthProvider();
      });

      await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('done'));
      expect(screen.getByTestId('authenticated').textContent).toBe('yes');
      expect(screen.getByTestId('user-email').textContent).toBe('alice@example.com');
      expect(screen.getByTestId('tenant').textContent).toBe('default');
      expect(screen.getByTestId('roles').textContent).toBe(Role.AUTHOR);
    });
  });

  // ─── Branch 6: Total failure — profile fetch throws ──────────────────────

  describe('when the initial profile fetch throws (no session at all)', () => {
    it('ends with isLoading=false and unauthenticated state', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('No session'));

      await act(async () => {
        renderWithAuthProvider();
      });

      await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('done'));
      expect(screen.getByTestId('authenticated').textContent).toBe('no');
      expect(screen.getByTestId('user-name').textContent).toBe('none');
    });
  });
});
