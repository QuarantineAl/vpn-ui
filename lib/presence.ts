// Which devices are connected right now.
//
// WireGuard has no "disconnect": a device that turns its tunnel off just goes
// quiet, and its last handshake keeps looking fresh for up to 3 minutes. But
// every profile we hand out sets PersistentKeepalive = 25, so a connected
// device sends us something at least every 25 seconds and its rx_bytes grows.
// So we watch rx_bytes: no new bytes for IDLE_SECONDS means it's gone, even
// when the handshake is still recent.
//
// The server samples the engine every POLL_MS from the moment it starts
// (instrumentation.ts), so it always knows when each device last sent
// something to within a poll, however long ago someone last opened the page.
import { isOnline } from './format';
import { listProfiles, type Profile } from './vpnApi';

// Two keepalives (one may be lost, or late on a sleeping phone) + one poll + slack.
export const IDLE_SECONDS = 70;
export const POLL_MS = 10_000;

// rx: the last rx_bytes seen. since: when it last grew (or when we first saw it).
type Seen = { rx: number; since: number };

export class Presence {
  private seen = new Map<string, Seen>();
  private sampledAt = -Infinity;

  // Record a full list from the engine, asked for at `at` (unix seconds).
  observe(profiles: Profile[], at: number): void {
    // A slow reply can land after a newer one; it has nothing new to say.
    if (at < this.sampledAt) return;
    this.sampledAt = at;
    const names = new Set<string>();
    for (const p of profiles) {
      names.add(p.name);
      const s = this.seen.get(p.name);
      // New, grew, or shrank (the counter reset: the profile was made again).
      if (!s || p.rx_bytes !== s.rx) this.seen.set(p.name, { rx: p.rx_bytes, since: at });
    }
    // Forget revoked profiles.
    for (const name of this.seen.keys()) if (!names.has(name)) this.seen.delete(name);
  }

  // Connected: a recent handshake, and bytes from it in the last IDLE_SECONDS.
  // A device we haven't watched for that long yet gets the benefit of the doubt.
  connected(p: Profile, now: number): boolean {
    if (!isOnline(p.last_handshake, now)) return false;
    const s = this.seen.get(p.name);
    return !s || now - s.since < IDLE_SECONDS;
  }
}

// One tracker per server process; on globalThis so instrumentation, every
// route bundle, and dev reloads share it.
const store = globalThis as typeof globalThis & {
  __vpnPresence?: { presence: Presence; started: boolean };
};
const state = (store.__vpnPresence ??= { presence: new Presence(), started: false });

const nowSeconds = () => Math.floor(Date.now() / 1000);

// Sample every POLL_MS for as long as the server runs. Each poll waits for the
// last one to finish, so they never overlap. Safe to call more than once.
export function startPresence(list: () => Promise<Profile[]> = listProfiles): void {
  if (state.started) return;
  state.started = true;
  const tick = async () => {
    const at = nowSeconds(); // stamp with when we asked, not when it answered
    try {
      state.presence.observe(await list(), at);
    } catch {
      // The engine is busy or down; try again next time.
    }
    setTimeout(tick, POLL_MS).unref?.();
  };
  void tick();
}

// The names of the profiles connected now, from a list asked for at `at`.
export function connectedNow(profiles: Profile[], at: number): string[] {
  startPresence(); // in case instrumentation didn't run (tests, odd setups)
  state.presence.observe(profiles, at);
  return profiles.filter((p) => state.presence.connected(p, at)).map((p) => p.name);
}
