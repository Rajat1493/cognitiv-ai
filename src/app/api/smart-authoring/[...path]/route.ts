import { type NextRequest } from 'next/server';

import { proxyRequest } from '@/lib/api/proxy';

export const dynamic = 'force-dynamic';

async function handler(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyRequest(request, {
    serviceName: 'smart_authoring',
    baseUrl: process.env.SMART_AUTHORING_SERVICE_URL,
    path,
  });
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
