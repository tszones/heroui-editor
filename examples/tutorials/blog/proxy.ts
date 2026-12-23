import { type NextRequest, NextResponse } from 'next/server';
import { isAdmin } from './lib/admin';

export const config = { matcher: '/admin/:path*' };

/** Runs before every page under /admin and makes the browser ask for it. */
export function proxy(request: NextRequest) {
  if (isAdmin(request.headers.get('authorization'))) return NextResponse.next();
  return new Response('Sign in to write.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Field Notes"' },
  });
}
