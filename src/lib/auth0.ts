import { Auth0Client } from '@auth0/nextjs-auth0/server';

import { env } from '@/lib/env';

const audience = env.AUTH0_AUDIENCE;
const scope = env.AUTH0_SCOPE;

export const auth0 = new Auth0Client({
  signInReturnToPath: '/en/dashboard',
  authorizationParameters: {
    ...(audience ? { audience } : {}),
    ...(scope ? { scope } : {}),
  },
  session: {
    cookie: {
      name: 'bhrigu_session',
    },
  },
});

/**
 * Extract the UUID portion from an Auth0 `sub` claim.
 * e.g. "waad|BhriguConnection|e2f66398-8448-470a-ab7e-a32fb66be768" → "e2f66398-8448-470a-ab7e-a32fb66be768"
 *
 * If `full` is true, returns the raw `sub` as-is.
 */
export function extractSubjectId(sub: string, full = false): string {
  if (full) return sub;
  const parts = sub.split('|');
  return parts[parts.length - 1];
}
