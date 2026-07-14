import type { AxiosInstance } from 'axios';

/**
 * Attaches an Auth0 Bearer token to every outgoing request on the given
 * Axios instance by reading the server-side session via GET /api/auth/token.
 *
 * If the token fetch fails (e.g. network error, session expired), the request
 * proceeds without the Authorization header — the downstream API will return 401.
 */
export function attachBearerToken(client: AxiosInstance): void {
  client.interceptors.request.use(async (config) => {
    try {
      const res = await fetch('/auth/access-token');
      if (res.ok) {
        const { token } = (await res.json()) as { token?: string };
        if (token) {
          config.headers.set('Authorization', `Bearer ${token}`);
        }
      }
    } catch {
      // Proceed without auth — server will return 401 if required.
    }
    return config;
  });
}
