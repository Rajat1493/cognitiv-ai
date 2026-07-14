import { NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/token
 *
 * Returns the current user's Auth0 access token for use by client-side
 * Axios interceptors that need to attach a Bearer token to outgoing requests.
 * The token is read from the server-side Auth0 session — it is never stored
 * client-side beyond the in-flight request.
 */
export async function GET() {
  try {
    const { token } = await auth0.getAccessToken();
    return NextResponse.json({ token });
  } catch {
    return NextResponse.json({ error: 'not_authenticated' }, { status: 401 });
  }
}
