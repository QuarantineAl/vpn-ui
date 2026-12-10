// Small text helpers for the Profiles page.

const UNITS = ['KiB', 'MiB', 'GiB', 'TiB'];
// Joins a number to its unit so a line never breaks between them.
const NBSP = ' ';

// 0 -> "0 B", 512 -> "512 B", 1024 -> "1 KiB", 1.5 MiB -> "1.5 MiB".
// One decimal below 10, whole numbers from 10 up.
export function humanBytes(n: number): string {
  if (!Number.isFinite(n) || n < 1024) return `${Math.max(0, Math.floor(n || 0))}${NBSP}B`;
  let value = n;
  let unit = '';
  for (const u of UNITS) {
    if (value < 1024) break;
    value /= 1024;
    unit = u;
  }
  const text = value < 10 ? String(Math.round(value * 10) / 10) : String(Math.round(value));
  return `${text}${NBSP}${unit}`;
}

// `seconds` is a unix time (the last handshake); `now` too.
// null or 0 means the device never connected.
export function humanAge(seconds: number | null, now: number): string {
  if (!seconds) return 'never';
  const ago = Math.max(0, now - seconds);
  if (ago < 60) return 'just now';
  if (ago < 3600) return `${Math.floor(ago / 60)}m ago`;
  if (ago < 86400) return `${Math.floor(ago / 3600)}h ago`;
  return `${Math.floor(ago / 86400)}d ago`;
}

// WireGuard redoes the handshake about every 2 minutes while a tunnel is in
// use, so a handshake in the last 3 minutes means the device is connected.
export const ONLINE_SECONDS = 180;

export function isOnline(seconds: number | null, now: number): boolean {
  return !!seconds && now - seconds <= ONLINE_SECONDS;
}

// Is this profile connected? `connected` is the list from lib/presence.ts;
// without one, go by the handshake.
export function profileOnline(
  p: { name: string; last_handshake: number | null },
  now: number,
  connected?: readonly string[],
): boolean {
  return connected ? connected.includes(p.name) : isOnline(p.last_handshake, now);
}

// "Online", "Never", or "5m ago". Pass `online` when you know better than
// the handshake (see lib/presence.ts).
export function lastSeen(seconds: number | null, now: number, online = isOnline(seconds, now)): string {
  if (online) return 'Online';
  if (!seconds) return 'Never';
  return humanAge(seconds, now);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2 Dec" this year, "15 Mar 2025" before. In UTC, so the server and the
// browser always agree.
export function shortDate(iso: string, now: number): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  const d = new Date(ms);
  const text = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return d.getUTCFullYear() === new Date(now * 1000).getUTCFullYear() ? text : `${text} ${d.getUTCFullYear()}`;
}

// "vpn.example.com:51820" -> "vpn.example.com"; "[2001:db8::1]:51820" -> "2001:db8::1".
export function endpointHost(endpoint: string): string {
  const v6 = /^\[([^\]]+)\](?::\d+)?$/.exec(endpoint);
  if (v6) return v6[1];
  return endpoint.replace(/:\d+$/, '');
}
