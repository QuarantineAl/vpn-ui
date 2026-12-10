import { type NextRequest, NextResponse } from 'next/server';
import { currentEmail } from './lib/identity';

// Shown to anyone without a valid sign-in. It shows no data.
const FORBIDDEN_HTML = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VPN</title></head>
<body><main><h1>403</h1><p>Sign in at vpn.&lt;your domain&gt;.</p></main></body>
</html>`;

// Every page needs a signed-in person, except the health check.
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/healthz') return NextResponse.next();
  if (!currentEmail(request.headers)) {
    return new NextResponse(FORBIDDEN_HTML, {
      status: 403,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  return NextResponse.next();
}

// Everything except Next's own static files.
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
