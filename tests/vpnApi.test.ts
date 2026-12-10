import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { addProfile, callVpnApi, listProfiles, VpnApiError } from '../lib/vpnApi';

let dir: string;
let sock: string;
let server: Server | undefined;
const conns = new Set<Socket>();

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'vpn-ui-'));
  sock = join(dir, 'api.sock');
});

afterEach(async () => {
  vi.restoreAllMocks();
  delete process.env.VPN_API_SOCKET;
  for (const c of conns) c.destroy();
  conns.clear();
  if (server) await new Promise((r) => server!.close(r));
  server = undefined;
  rmSync(dir, { recursive: true, force: true });
});

// Starts a fake engine on the temp socket.
function serve(onConn: (c: Socket) => void) {
  server = createServer((c) => {
    conns.add(c);
    onConn(c);
  });
  return new Promise<void>((resolve) => server!.listen(sock, resolve));
}

// A fake engine that answers every request line with `reply`.
function serveReply(reply: string, seen?: string[]) {
  return serve((c) => {
    let buf = '';
    c.on('data', (d) => {
      buf += d.toString();
      if (buf.includes('\n')) {
        seen?.push(buf);
        c.end(reply);
      }
    });
  });
}

async function expectCode(p: Promise<unknown>, code: string) {
  const err = await p.then(
    () => null,
    (e) => e,
  );
  expect(err).toBeInstanceOf(VpnApiError);
  expect((err as VpnApiError).code).toBe(code);
  return err as VpnApiError;
}

test('sends exactly the JSON line', async () => {
  const seen: string[] = [];
  await serveReply('{"ok":true}\n', seen);
  const req = { op: 'status' };
  await callVpnApi(req, { socketPath: sock });
  expect(seen).toEqual([JSON.stringify(req) + '\n']);
});

test('listProfiles returns the profiles array', async () => {
  const profiles = [
    {
      name: 'phone',
      kind: 'full',
      address: '10.9.0.2',
      created_at: '2026-12-10T10:00:00Z',
      created_by: 'a@b.test',
      last_handshake: null,
      rx_bytes: 0,
      tx_bytes: 0,
    },
  ];
  await serveReply(JSON.stringify({ ok: true, profiles }) + '\n');
  process.env.VPN_API_SOCKET = sock;
  expect(await listProfiles()).toEqual(profiles);
});

test('an engine error becomes VpnApiError with its code and message', async () => {
  await serveReply('{"ok":false,"code":"exists","error":"already there"}\n');
  const err = await expectCode(callVpnApi({ op: 'list' }, { socketPath: sock }), 'exists');
  expect(err.message).toBe('already there');
});

test('an empty reply is unavailable', async () => {
  await serve((c) => c.on('data', () => c.end()));
  await expectCode(callVpnApi({ op: 'list' }, { socketPath: sock }), 'unavailable');
});

test('a missing socket is unavailable', async () => {
  await expectCode(callVpnApi({ op: 'list' }, { socketPath: join(dir, 'nope.sock') }), 'unavailable');
});

test('a server that never replies times out as unavailable', async () => {
  await serve(() => {});
  const t0 = Date.now();
  await expectCode(callVpnApi({ op: 'list' }, { socketPath: sock, timeoutMs: 200 }), 'unavailable');
  expect(Date.now() - t0).toBeLessThan(1000);
});

test('a reply that is not JSON is internal', async () => {
  await serveReply('hello\n');
  await expectCode(callVpnApi({ op: 'list' }, { socketPath: sock }), 'internal');
});

test('still returns the engine reply when the write fails first', async () => {
  await serve((c) => {
    c.once('data', () => {
      c.end('{"ok":false,"code":"bad_request","error":"too long"}\n');
    });
  });
  const big = { op: 'add', name: 'x'.repeat(70000), kind: 'full', by: 'a@b.test' };
  const err = await expectCode(callVpnApi(big, { socketPath: sock }), 'bad_request');
  expect(err.message).toBe('too long');
});

test('the client config never reaches the console', async () => {
  const secret = 'PrivateKey = SECRET-KEY-VALUE';
  const profile = {
    name: 'phone',
    kind: 'internet-only',
    address: '10.9.0.3',
    created_at: '2026-12-10T10:00:00Z',
    created_by: 'a@b.test',
    last_handshake: null,
    rx_bytes: 0,
    tx_bytes: 0,
  };
  await serveReply(JSON.stringify({ ok: true, profile, config: `[Interface]\n${secret}\n` }) + '\n');
  process.env.VPN_API_SOCKET = sock;
  const spies = (['log', 'info', 'warn', 'error'] as const).map((m) =>
    vi.spyOn(console, m).mockImplementation(() => {}),
  );
  const result = await addProfile('phone', 'internet-only', 'a@b.test');
  expect(result.config).toContain(secret);
  for (const s of spies) {
    expect(JSON.stringify(s.mock.calls)).not.toContain('SECRET-KEY-VALUE');
  }
});
