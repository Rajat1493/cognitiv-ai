import { NextRequest, NextResponse } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { auth0 } from './lib/auth0';

const intlMiddleware = createIntlMiddleware(routing);

const PUBLIC_PATHS = ['/login', '/forgot-password', '/equipment-master'];
const SESSION_COOKIE = 'bhrigu_session';

// The Auth0 SDK chunks large session cookies (bhrigu_session__0, __1, etc.)
function hasSessionCookie(request: NextRequest): boolean {
  if (request.cookies.has(SESSION_COOKIE)) return true;
  const cookieNames = request.cookies.getAll().map((c) => c.name);
  return cookieNames.some((name) => name.startsWith(`${SESSION_COOKIE}__`));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Auth0 SDK handles /auth/* routes (login, callback, logout, profile)
  if (pathname.startsWith('/auth/')) {
    return await auth0.middleware(request);
  }

  // Skip middleware for API routes
  if (pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  // Extract locale from pathname
  const localeMatch = pathname.match(/^\/(en|de)(\/|$)/);

  if (!localeMatch) {
    return intlMiddleware(request);
  }

  const locale = localeMatch[1];
  const pathWithoutLocale = pathname.replace(/^\/(en|de)/, '') || '/';
  const isPublic = PUBLIC_PATHS.some((p) => pathWithoutLocale.startsWith(p));
  const hasSession = hasSessionCookie(request);

  // Redirect unauthenticated users to login (for protected paths)
  if (!isPublic && !hasSession && pathWithoutLocale !== '/') {
    return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  }

  // Redirect root to login if not authenticated
  if (pathWithoutLocale === '/' && !hasSession) {
    return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  }

  // Redirect authenticated users away from login page
  if (pathWithoutLocale === '/login' && hasSession) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/', '/(de|en)/:path*', '/auth/:path*', '/((?!api|_next|fonts|favicon).*)'],
};
