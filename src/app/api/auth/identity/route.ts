import { NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0';
import type { IdentityUserResponse } from '@/lib/auth/types';

import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

const IDENTITY_SERVICE_URL = env.IDENTITY_SERVICE_URL ?? 'http://localhost:8080/api';

export async function GET() {
  try {
    // 1. Get Auth0 session
    const session = await auth0.getSession();
    if (!session?.user?.sub) {
      return NextResponse.json({ error: 'not_authenticated' }, { status: 401 });
    }

    // 2. Get access token for Authorization header
    let accessToken: string | null = null;
    try {
      const tokenResult = await auth0.getAccessToken();
      accessToken = tokenResult.token;
    } catch {
      // Token may not be available — continue without it
    }

    // 3. Use the full Auth0 sub claim as the subject ID
    const subjectId = session.user.sub;
    // 4. Call identity service
    const identityUrl = `${IDENTITY_SERVICE_URL}/api/v1/identity/users/${encodeURIComponent(subjectId)}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const res = await fetch(identityUrl, { headers });

    if (!res.ok) {
      return NextResponse.json(
        {
          error: 'identity_service_error',
          status: res.status,
          message: `Identity service returned ${res.status}`,
        },
        { status: 502 },
      );
    }

    const identityUser: IdentityUserResponse = await res.json();

    // 5. Return Auth0 profile + identity data
    return NextResponse.json({
      auth0Profile: {
        sub: session.user.sub,
        email: session.user.email,
        name: session.user.name,
        picture: session.user.picture,
        nickname: session.user.nickname,
        org_id: session.user.org_id,
      },
      identity: identityUser,
    });
  } catch (error) {
    return NextResponse.json({ error: 'internal_error', message: String(error) }, { status: 500 });
  }
}
