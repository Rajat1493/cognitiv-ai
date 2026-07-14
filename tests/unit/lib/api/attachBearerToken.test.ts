import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';

import { attachBearerToken } from '@/lib/api/attachBearerToken';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeClient() {
  return axios.create({ baseURL: 'https://api.example.com' });
}

/**
 * Runs the request interceptors registered on a client against a minimal
 * request config and returns the (modified) config.
 *
 * Axios stores request interceptors in LIFO order — each interceptor in the
 * `handlers` array has { fulfilled, rejected } shape.
 * We run them in insertion order (reversed from Axios internal order) so
 * that `attachBearerToken`'s interceptor executes first, matching production.
 */
async function runRequestInterceptors(
  client: ReturnType<typeof axios.create>,
): Promise<Record<string, unknown>> {
  // We access the private interceptors manager. This is intentional for unit testing.

  const manager = client.interceptors.request as any;
  const handlers: { fulfilled?: (cfg: unknown) => unknown }[] = [];

  // forEach iterates in insertion order
  manager.forEach((h: { fulfilled?: (cfg: unknown) => unknown }) => {
    handlers.push(h);
  });

  let config: Record<string, unknown> = {
    headers: new axios.AxiosHeaders(),
    url: '/ping',
    method: 'get',
  };

  // Run interceptors in insertion order
  for (const handler of handlers) {
    if (handler.fulfilled) {
      config = (await handler.fulfilled(config)) as Record<string, unknown>;
    }
  }

  return config;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('attachBearerToken', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('when /api/auth/token returns a valid token', () => {
    beforeEach(() => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ token: 'test-jwt-token' }),
      } as Response);
    });

    it('sets Authorization Bearer header on the outgoing request', async () => {
      const client = makeClient();
      attachBearerToken(client);

      const config = await runRequestInterceptors(client);
      const headers = config.headers as import('axios').AxiosHeaders;

      expect(headers.get('Authorization')).toBe('Bearer test-jwt-token');
    });
  });

  describe('when /api/auth/token returns ok=false', () => {
    beforeEach(() => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      } as Response);
    });

    it('does NOT set Authorization header', async () => {
      const client = makeClient();
      attachBearerToken(client);

      const config = await runRequestInterceptors(client);
      const headers = config.headers as import('axios').AxiosHeaders;

      expect(headers.get('Authorization')).toBeFalsy();
    });
  });

  describe('when token field is absent in the response', () => {
    beforeEach(() => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);
    });

    it('does NOT set Authorization header', async () => {
      const client = makeClient();
      attachBearerToken(client);

      const config = await runRequestInterceptors(client);
      const headers = config.headers as import('axios').AxiosHeaders;

      expect(headers.get('Authorization')).toBeFalsy();
    });
  });

  describe('when fetch throws (network error / session expired)', () => {
    beforeEach(() => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network failure'));
    });

    it('swallows the error and proceeds without Authorization header', async () => {
      const client = makeClient();
      attachBearerToken(client);

      // Should resolve without throwing (error is swallowed)
      const config = await runRequestInterceptors(client);
      const headers = config.headers as import('axios').AxiosHeaders;

      expect(headers.get('Authorization')).toBeFalsy();
    });
  });

  it('can be called on multiple distinct clients without cross-contamination', async () => {
    let callCount = 0;
    global.fetch = vi.fn().mockImplementation(() => {
      callCount += 1;
      return Promise.resolve({
        ok: true,
        json: async () => ({ token: `token-${callCount}` }),
      } as Response);
    });

    const clientA = makeClient();
    const clientB = makeClient();
    attachBearerToken(clientA);
    attachBearerToken(clientB);

    const configA = await runRequestInterceptors(clientA);
    const configB = await runRequestInterceptors(clientB);

    const headerA = (configA.headers as import('axios').AxiosHeaders).get(
      'Authorization',
    ) as string;
    const headerB = (configB.headers as import('axios').AxiosHeaders).get(
      'Authorization',
    ) as string;

    // Each client gets its own fetch call (independent interceptors)
    expect(headerA).toMatch(/^Bearer token-/);
    expect(headerB).toMatch(/^Bearer token-/);
    expect(headerA).not.toBe(headerB);
  });
});
