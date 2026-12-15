import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIES = ['beyond_ai.session_token', '__Secure-beyond_ai.session_token'];

/**
 * Optimistic UX redirect for browser requests to /admin/*.
 * Real authentication and RBAC authorization are always enforced inside
 * server-only Data Access Layer guards and Server Components.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
    return NextResponse.next();
  }

  const hasSessionCookie = SESSION_COOKIES.some((name) => Boolean(request.cookies.get(name)?.value));
  if (!hasSessionCookie) {
    const loginUrl = new URL('/admin/login', request.url);
    const requestedPath = `${pathname}${search}`;
    if (requestedPath.startsWith('/admin') && !requestedPath.startsWith('//')) {
      loginUrl.searchParams.set('next', requestedPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
