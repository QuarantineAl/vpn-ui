// Run the built app as if signed in, for looking at it in a browser:
//   npm run build && node scripts/dev-signed-in.mjs
// Starts the fake engine, the app on 8080, and a small proxy on 18090 that adds
// the X-Forwarded-Email header oauth2-proxy would add. Open http://localhost:18090.
import { spawn } from 'node:child_process';
import { createServer, request } from 'node:http';
import { cpSync, existsSync } from 'node:fs';

const sock = '/tmp/vpn-ui-dev.sock';
const email = process.env.DEV_EMAIL ?? 'dev@example.com';
cpSync('.next/static', '.next/standalone/.next/static', { recursive: true });
if (existsSync('public')) cpSync('public', '.next/standalone/public', { recursive: true });

const kids = [
  spawn('node', ['tests/helpers/fake-engine.mjs', sock], { stdio: 'inherit' }),
  spawn('node', ['.next/standalone/server.js'], {
    stdio: 'inherit',
    env: { ...process.env, PORT: '8080', HOSTNAME: '127.0.0.1', VPN_API_SOCKET: sock },
  }),
];
process.on('SIGINT', () => { kids.forEach((k) => k.kill()); process.exit(0); });
process.on('SIGTERM', () => { kids.forEach((k) => k.kill()); process.exit(0); });

createServer((req, res) => {
  const up = request(
    { host: '127.0.0.1', port: 8080, path: req.url, method: req.method,
      headers: { ...req.headers, 'x-forwarded-email': email } },
    (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); },
  );
  up.on('error', () => { res.writeHead(502); res.end('app not up yet'); });
  req.pipe(up);
}).listen(18090, () => console.log(`signed in as ${email}: http://localhost:18090`));
