// Small text helpers for the Profiles page.

const UNITS = ['KiB', 'MiB', 'GiB', 'TiB'];

// 0 -> "0B", 512 -> "512B", 1024 -> "1KiB", 1.5 MiB -> "1.5MiB".
// One decimal below 10, whole numbers from 10 up.
export function humanBytes(n: number): string {
  if (!Number.isFinite(n) || n < 1024) return `${Math.max(0, Math.floor(n || 0))}B`;
  let value = n;
  let unit = '';
  for (const u of UNITS) {
    if (value < 1024) break;
    value /= 1024;
    unit = u;
  }
  const text = value < 10 ? String(Math.round(value * 10) / 10) : String(Math.round(value));
  return `${text}${unit}`;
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
