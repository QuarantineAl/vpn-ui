// Which devices are connected right now.
//
// WireGuard has no "disconnect": a device that turns its tunnel off just goes
// quiet, and its last handshake keeps looking fresh for up to 3 minutes. But
// every profile we hand out sets PersistentKeepalive = 25, so a connected
// device sends us something at least every 25 seconds and its rx_bytes grows.
// So we watch rx_bytes: no new bytes for IDLE_SECONDS means it's gone, even
// when the handshake is still recent.
//
// While someone has the page open we sample the engine every POLL_MS, so we
// know when each device last sent something to within a poll, not just
// between two page loads. We stop when nobody has looked for a while.
import { isOnline } from './format';
import { listProfiles, type Profile } from './vpnApi';

// 25 s keepalive + one poll + slack for a lost packet.
export const IDLE_SECONDS = 45;
const POLL_MS = 10_000;
const STOP_AFTER_MS = 10 * 60_000;

type Seen = { rx: number; since: number }; // since: when we first saw this rx value

export class Presence {
  private seen = new Map<string, Seen>();

  // Record a fresh list from the engine. `now` is unix seconds.
  observe(profiles: Profile[], now: number): void {
    for (const p of profiles) {
      const s = this.seen.get(p.name);
      // A new value (or a reset, if the profile was revoked and made again).
      if (!s || s.rx !== p.rx_bytes) this.seen.set(p.name, { rx: p.rx_bytes, since: now });
    }
  }

  // Connected: a recent handshake, and no sign it has gone quiet since.
  connected(p: Profile, now: number): boolean {
    if (!isOnline(p.last_handshake, now)) return false;
    const s = this.seen.get(p.name);
    // Nothing to go on yet but the handshake.
    if (!s || s.rx !== p.rx_bytes) return true;
    return now - s.since < IDLE_SECONDS;
  }
}

// One tracker per server process; on globalThis so every route bundle (and
// dev reloads) share it.
const store = globalThis as typeof globalThis & {
  __vpnPresence?: { presence: Presence; timer: ReturnType<typeof setInterval> | null; lastViewed: number };
};
const state = (store.__vpnPresence ??= { presence: new Presence(), timer: null, lastViewed: 0 });

const nowSeconds = () => Math.floor(Date.now() / 1000);

// Keep sampling while the page is being looked at.
function watch(): void {
  state.lastViewed = Date.now();
  if (state.timer) return;
  state.timer = setInterval(async () => {
    if (Date.now() - state.lastViewed > STOP_AFTER_MS) {
      clearInterval(state.timer!);
      state.timer = null;
      return;
    }
    try {
      state.presence.observe(await listProfiles(), nowSeconds());
    } catch {
      // The engine is busy or down; try again next time.
    }
  }, POLL_MS);
  state.timer.unref?.();
}

// The names of the profiles connected right now, from a list just fetched.
export function connectedNow(profiles: Profile[], now: number): string[] {
  state.presence.observe(profiles, now);
  watch();
  return profiles.filter((p) => state.presence.connected(p, now)).map((p) => p.name);
}
