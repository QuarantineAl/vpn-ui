// A pretend VPN engine for running the app by hand:
//   node tests/helpers/fake-engine.mjs /tmp/vpn.sock
//   VPN_API_SOCKET=/tmp/vpn.sock npm start
// It keeps profiles in memory and answers like the real engine's socket.
import { createServer } from 'node:net';
import { rmSync, appendFileSync } from 'node:fs';

const path = process.argv[2] ?? '/tmp/vpn-ui-fake.sock';
// Set FAKE_ENGINE_LOG=1 to append every request, one line each, to <socket>.log.
const logFile = process.env.FAKE_ENGINE_LOG ? `${path}.log` : null;
const now = () => Math.floor(Date.now() / 1000);
const profiles = [
  { name: 'ops-laptop', kind: 'full', address: '10.67.0.2', created_at: '2026-12-01T10:00:00Z', created_by: 'ops@example.com', last_handshake: now() - 300, rx_bytes: 29 * 1024, tx_bytes: 1.5 * 1024 * 1024 },
  { name: 'bob-phone', kind: 'internet-only', address: '10.67.0.128', created_at: '2026-12-02T08:00:00Z', created_by: 'bob.with.a.long.address@example.com', last_handshake: null, rx_bytes: 0, tx_bytes: 512 },
];
// Like the real engine: full from .2, internet-only from .128 (same /24).
let nextFull = 3;
let nextInternet = 129;

function answer(req) {
  switch (req.op) {
    case 'status':
      return { ok: true, interface: 'wg-quarantine', up: true, endpoint: 'vpn.example.com:51820', public_key: 'x'.repeat(43) + '=' };
    case 'list':
      return { ok: true, profiles };
    case 'add': {
      if (!/^[a-z0-9-]{1,32}$/.test(req.name ?? '')) return { ok: false, code: 'invalid_name', error: 'name must be a-z, 0-9 and -, up to 32 characters' };
      if (req.kind !== 'full' && req.kind !== 'internet-only') return { ok: false, code: 'invalid_kind', error: 'kind must be full or internet-only' };
      if (req.name === 'taken' || profiles.some((p) => p.name === req.name)) return { ok: false, code: 'exists', error: `a profile named ${req.name} already exists` };
      const address = `10.67.0.${req.kind === 'full' ? nextFull++ : nextInternet++}`;
      const profile = { name: req.name, kind: req.kind, address, created_at: new Date().toISOString(), created_by: req.by, last_handshake: null, rx_bytes: 0, tx_bytes: 0 };
      profiles.push(profile);
      const config = `[Interface]\nPrivateKey = ${'k'.repeat(43)}=\nAddress = ${address}/32\nDNS = 10.67.0.1\n\n[Peer]\nPublicKey = ${'p'.repeat(43)}=\nAllowedIPs = 0.0.0.0/0\nEndpoint = vpn.example.com:51820\nPersistentKeepalive = 25\n`;
      return { ok: true, profile, config };
    }
    case 'remove': {
      const i = profiles.findIndex((p) => p.name === req.name);
      if (i < 0) return { ok: false, code: 'not_found', error: `no profile named ${req.name}` };
      profiles.splice(i, 1);
      return { ok: true };
    }
    default:
      return { ok: false, code: 'bad_request', error: 'unknown op' };
  }
}

rmSync(path, { force: true });
createServer((c) => {
  let buf = '';
  c.setEncoding('utf8');
  c.on('data', (d) => {
    buf += d;
    if (!buf.includes('\n')) return;
    let reply;
    try {
      if (logFile) {
        try {
          appendFileSync(logFile, buf.split('\n')[0] + '\n');
        } catch {
          // A logging problem must not change the reply.
        }
      }
      reply = answer(JSON.parse(buf.split('\n')[0]));
    } catch {
      reply = { ok: false, code: 'bad_request', error: 'not JSON' };
    }
    c.end(JSON.stringify(reply) + '\n');
  });
}).listen(path, () => console.log(`fake engine on ${path}`));
