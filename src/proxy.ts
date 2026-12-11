import { NextResponse, type NextRequest } from 'next/server';
import { PATH_HEADER } from '@/lib/request-path';

// Tells server code which page was asked for (see request-path.ts). Always overwrites the header,
// so a browser cannot choose it, and login only ever redirects to a same-site path anyway.
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.searchParams.delete('_rsc');
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, url.pathname + url.search);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Pages only: not the login page, KYC file downloads, build assets or the icon.
  matcher: ['/((?!_next/static|_next/image|login|files/|icon|apple-icon|favicon.ico).*)'],
};
