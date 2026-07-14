import { NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0';

const DEFAULT_BASE_URL = 'http://localhost:8083';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const runId = url.searchParams.get('runId');
  const documentId = url.searchParams.get('documentId');

  if (!runId || !documentId) {
    return NextResponse.json(
      { error: 'Missing required query params: runId, documentId' },
      { status: 400 },
    );
  }

  let authHeader: string | undefined;
  try {
    const { token } = await auth0.getAccessToken();
    if (token) authHeader = `Bearer ${token}`;
  } catch {
    // Proceed without auth header — the upstream API will return 401 if required.
  }

  const baseUrl = process.env.SMART_AUTHORING_SERVICE_URL ?? DEFAULT_BASE_URL;
  const upstreamUrl = `${baseUrl}/api/v1/documents/schema-output/${encodeURIComponent(runId)}?documentId=${encodeURIComponent(documentId)}`;

  const upstreamResponse = await fetch(upstreamUrl, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...(authHeader ? { Authorization: authHeader } : {}),
    },
    cache: 'no-store',
  });

  const contentType = upstreamResponse.headers.get('content-type') ?? '';

  if (!upstreamResponse.ok) {
    const errorBody = contentType.includes('application/json')
      ? await upstreamResponse.json().catch(() => null)
      : await upstreamResponse.text().catch(() => '');
    return NextResponse.json(
      {
        error: 'Upstream error',
        status: upstreamResponse.status,
        body: errorBody,
      },
      { status: upstreamResponse.status },
    );
  }

  if (contentType.includes('application/json')) {
    const body = await upstreamResponse.json();
    return NextResponse.json(body, { status: 200 });
  }

  const body = await upstreamResponse.text();
  return NextResponse.json({ raw: body }, { status: 200 });
}
