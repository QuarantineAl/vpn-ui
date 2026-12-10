import { type NextRequest, NextResponse } from 'next/server';
import { dark, light } from '@quarantineal/design-tokens';
import { currentEmail } from './lib/identity';

// Shown to anyone without a valid sign-in. It shows no data. It is plain HTML
// (no toolkit), so it gets the toolkit's colors straight from the tokens,
// light or dark as the browser prefers.
const vars = (theme: Record<string, string>) =>
  Object.entries(theme)
    .map(([name, value]) => `--${name}:${value};`)
    .join('');
// lucide "Lock", drawn inline.
const LOCK_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
const FORBIDDEN_HTML = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VPN</title>
<style>
:root{${vars(light)}--surface:#fff;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{${vars(dark)}--surface:${dark.canvasSoft}}.icon{background:var(--hairline)}}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:1.25rem;box-sizing:border-box;background:var(--canvas);color:var(--ink);font:0.9375rem/1.5 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
main{box-sizing:border-box;max-width:24rem;width:100%;background:var(--surface);border:1px solid var(--hairline);border-radius:12px;padding:2rem 1.5rem;text-align:center;display:flex;flex-direction:column;align-items:center;gap:0.75rem}
.icon{display:grid;place-items:center;width:3rem;height:3rem;border-radius:50%;background:var(--canvasSoft);color:var(--inkMute)}
h1{margin:0.25rem 0 0;font-size:1.25rem;font-weight:600}
p{margin:0;color:var(--inkMute)}
code{font-family:ui-monospace,'SF Mono',monospace;font-size:0.8125rem;color:var(--ink);white-space:nowrap}
a{display:inline-flex;align-items:center;min-height:44px;padding:0 0.5rem;color:var(--accent);text-underline-offset:0.2em}
a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
</style></head>
<body><main><span class="icon">${LOCK_ICON}</span><h1>You don't have access</h1><p>Ask an admin to give you the <code>vpn-ui:admin</code> role, then sign in again.</p><a href="/oauth2/sign_out">Sign out</a></main></body>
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
