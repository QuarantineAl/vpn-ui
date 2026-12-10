// Talks to the VPN engine over its unix socket: one JSON line in, one out.
// Never log replies: an add reply holds the profile's private key.
import { createConnection } from 'node:net';

export type Kind = 'full' | 'internet-only';

export type Profile = {
  name: string;
  kind: Kind;
  address: string;
  created_at: string;
  created_by: string;
  last_handshake: number | null;
  rx_bytes: number;
  tx_bytes: number;
};

export type VpnStatus = {
  interface: string;
  up: boolean;
  endpoint: string;
  public_key: string;
};

export type AddResult = { profile: Profile; config: string };

// `code` is an engine code (exists, full, ...) or "unavailable" when we
// couldn't get an answer at all.
export class VpnApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'VpnApiError';
    this.code = code;
  }
}

const DEFAULT_SOCKET = '/run/quarantine-vpn/api.sock';
const DEFAULT_TIMEOUT_MS = 10000;
const WRITE_CHUNK = 4096;
const WRITE_PAUSE_MS = 2;
const CONNECT_ERRORS = new Set(['ENOENT', 'ECONNREFUSED', 'EACCES']);

const unavailable = () => new VpnApiError('unavailable', "The VPN service isn't answering.");

export function callVpnApi(
  request: object,
  opts: { socketPath?: string; timeoutMs?: number } = {},
): Promise<Record<string, unknown>> {
  const path = opts.socketPath ?? process.env.VPN_API_SOCKET ?? DEFAULT_SOCKET;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return new Promise((resolve, reject) => {
    let buf = '';
    let done = false;
    const socket = createConnection({ path });

    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      socket.destroy();
      fn();
    };

    // A reply is the text up to the first newline (or until the engine closes).
    const parse = () => {
      const line = buf.split('\n')[0].trim();
      if (!line) return finish(() => reject(unavailable()));
      let reply: Record<string, unknown>;
      try {
        reply = JSON.parse(line);
      } catch {
        return finish(() => reject(new VpnApiError('internal', 'The VPN service sent a bad reply.')));
      }
      if (reply === null || typeof reply !== 'object' || Array.isArray(reply)) {
        return finish(() => reject(new VpnApiError('internal', 'The VPN service sent a bad reply.')));
      }
      if (reply.ok === false && typeof reply.code === 'string') {
        const msg = typeof reply.error === 'string' ? reply.error : 'The VPN service reported an error.';
        return finish(() => reject(new VpnApiError(reply.code as string, msg)));
      }
      if (reply.ok !== true) {
        return finish(() => reject(new VpnApiError('internal', 'unexpected reply from the VPN service')));
      }
      finish(() => resolve(reply));
    };

    const timer = setTimeout(() => finish(() => reject(unavailable())), timeoutMs);

    // Decode as UTF-8 across chunks, so a split multi-byte character is safe.
    socket.setEncoding('utf8');
    socket.on('connect', () => {
      // Write in small pieces and pause briefly between them. If
      // the engine rejects us and hangs up mid-write, its reply is read
      // before the next write fails. (One big write would lose the reply.)
      const payload = Buffer.from(JSON.stringify(request) + '\n', 'utf8');
      let offset = 0;
      const next = () => {
        if (done || offset >= payload.length) return;
        const piece = payload.subarray(offset, offset + WRITE_CHUNK);
        offset += WRITE_CHUNK;
        socket.write(piece, () => setTimeout(next, WRITE_PAUSE_MS));
      };
      next();
    });
    socket.on('data', (chunk) => {
      buf += chunk;
      if (buf.includes('\n')) parse();
    });
    socket.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code && CONNECT_ERRORS.has(err.code)) finish(() => reject(unavailable()));
      // Other errors (EPIPE, ECONNRESET): wait for 'close' and use what we got.
    });
    socket.on('close', () => {
      if (!done) parse();
    });
  });
}

export async function listProfiles(): Promise<Profile[]> {
  const reply = await callVpnApi({ op: 'list' });
  if (!Array.isArray(reply.profiles)) {
    throw new VpnApiError('internal', 'unexpected reply from the VPN service');
  }
  return reply.profiles as Profile[];
}

export async function addProfile(name: string, kind: Kind, by: string): Promise<AddResult> {
  const reply = await callVpnApi({ op: 'add', name, kind, by });
  if (typeof reply.config !== 'string' || reply.config === '' || !reply.profile) {
    throw new VpnApiError('internal', 'unexpected reply from the VPN service');
  }
  return { profile: reply.profile as Profile, config: reply.config };
}

export async function removeProfile(name: string, by: string): Promise<void> {
  await callVpnApi({ op: 'remove', name, by });
}

export async function getStatus(): Promise<VpnStatus> {
  const reply = await callVpnApi({ op: 'status' });
  return {
    interface: String(reply.interface ?? ''),
    up: reply.up === true,
    endpoint: String(reply.endpoint ?? ''),
    public_key: String(reply.public_key ?? ''),
  };
}
