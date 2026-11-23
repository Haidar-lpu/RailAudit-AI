import { NextResponse } from 'next/server';

export const SESSION_COOKIE_NAME = 'railaudit_session';

/**
 * Route protection middleware for RailAudit AI.
 * Checks for session token existence before routing into protected portals.
 * Fine-grained database authorization and role verification are enforced
 * in Node.js runtime inside server layouts and API route handlers.
 */
export function middleware(request) {
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  const isProtectedPath =
    pathname.startsWith('/passenger') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/auditor');

  if (isProtectedPath && !sessionToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/passenger/:path*',
    '/admin/:path*',
    '/auditor/:path*',
  ],
};

