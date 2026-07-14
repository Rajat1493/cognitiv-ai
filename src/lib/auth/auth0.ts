import axios from 'axios';

import { env } from '@/lib/env';

// =============================================================================
// Auth0 API service — server-side only
// Used for operations that require direct Auth0 API calls (e.g. password reset).
// Authentication flow is handled by @auth0/nextjs-auth0 SDK.
// =============================================================================

const AUTH0_CONNECTION = 'BhriguConnection';

// =============================================================================
// Request password reset
// =============================================================================

export async function requestPasswordReset(email: string): Promise<void> {
  await axios.post(
    `https://${env.AUTH0_DOMAIN}/dbconnections/change_password`,
    {
      client_id: env.AUTH0_CLIENT_ID,
      email,
      connection: AUTH0_CONNECTION,
    },
    {
      headers: { 'Content-Type': 'application/json' },
    },
  );
}

// =============================================================================
// Parse Auth0 error response
// =============================================================================

export function parseAuth0Error(error: unknown): {
  code: string;
  message: string;
} {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data as { error: string; error_description: string };
    return {
      code: data.error || 'unknown',
      message: data.error_description || 'An error occurred.',
    };
  }

  return {
    code: 'network_error',
    message: 'Unable to connect to authentication service.',
  };
}
