import { type NextRequest, NextResponse } from 'next/server';

import { auth0 } from '@/lib/auth0';

/**
 * Shared server-side proxy helper for internal backend services.
 *
 * Browsers cannot reach K8s-internal DNS names or internal-only ELBs, and
 * mixed-content rules block plain-HTTP calls from HTTPS pages. So the client
 * always calls same-origin `/api/<service>/...` paths; this helper forwards
 * the request to the real backend URL using a server-only env var, attaching
 * the Auth0 bearer token from the session cookie.
 */

const HOP_BY_HOP_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'content-length',
]);

interface ProxyOptions {
  serviceName: string;
  baseUrl: string | undefined;
  path: string[];
}

export async function proxyRequest(
  request: NextRequest,
  { serviceName, baseUrl, path }: ProxyOptions,
): Promise<NextResponse> {
  if (!baseUrl) {
    return NextResponse.json(
      {
        error: `${serviceName}_not_configured`,
        message: `${serviceName.toUpperCase()}_SERVICE_URL is not set on the server.`,
      },
      { status: 503 },
    );
  }

  const forwardedHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      forwardedHeaders[key] = value;
    }
  });

  try {
    const { token } = await auth0.getAccessToken();
    if (token) forwardedHeaders['authorization'] = `Bearer ${token}`;
  } catch {
    // No session token — upstream will return 401 if one is required.
  }

  // Skip ngrok browser interstitial warning page
  forwardedHeaders['ngrok-skip-browser-warning'] = 'true';

  const upstreamUrl = `${baseUrl.replace(/\/+$/, '')}/${path.join('/')}${request.nextUrl.search}`;

  const init: RequestInit = {
    method: request.method,
    headers: forwardedHeaders,
    cache: 'no-store',
    redirect: 'manual',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'DELETE') {
    init.body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, init);
  } catch (err) {
    return NextResponse.json(
      {
        error: `${serviceName}_unreachable`,
        message: err instanceof Error ? err.message : 'Upstream fetch failed',
      },
      { status: 502 },
    );
  }

  // fetch() in Node already decodes gzip/br bodies, so content-encoding
  // must be dropped from the response or the browser will double-decode.
  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_HEADERS.has(lower) || lower === 'content-encoding') return;
    responseHeaders.set(key, value);
  });

  // For 204 No Content (and 304), body must be null.
  if (upstream.status === 204 || upstream.status === 304) {
    return new NextResponse(null, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  }

  const body = await upstream.arrayBuffer();
  return new NextResponse(body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
