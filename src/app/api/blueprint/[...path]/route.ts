import { type NextRequest } from 'next/server';

import { proxyRequest } from '@/lib/api/proxy';

export const dynamic = 'force-dynamic';

async function handler(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyRequest(request, {
    serviceName: 'blueprint',
    baseUrl: process.env.BLUEPRINT_SERVICE_URL,
    path,
  });
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
