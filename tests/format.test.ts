import { expect, test } from 'vitest';
import { endpointHost, humanAge, humanBytes, isOnline, lastSeen, profileOnline, shortDate } from '../lib/format';

// The number and its unit are joined by a no-break space, so they never wrap apart.
const nb = (s: string) => s.replace(' ', ' ');

test('humanBytes gives the brief\'s examples', () => {
  expect(humanBytes(0)).toBe(nb('0 B'));
  expect(humanBytes(512)).toBe(nb('512 B'));
  expect(humanBytes(1024)).toBe(nb('1 KiB'));
  expect(humanBytes(29 * 1024)).toBe(nb('29 KiB'));
  expect(humanBytes(1.5 * 1024 * 1024)).toBe(nb('1.5 MiB'));
});

test('humanBytes copes with big and odd numbers', () => {
  expect(humanBytes(3 * 1024 ** 4)).toBe(nb('3 TiB'));
  expect(humanBytes(-5)).toBe(nb('0 B'));
  expect(humanBytes(Number.NaN)).toBe(nb('0 B'));
});

test('humanAge', () => {
  const now = 1_800_000_000;
  expect(humanAge(null, now)).toBe('never');
  expect(humanAge(0, now)).toBe('never');
  expect(humanAge(now - 20, now)).toBe('just now');
  expect(humanAge(now + 5, now)).toBe('just now'); // clock skew
  expect(humanAge(now - 5 * 60, now)).toBe('5m ago');
  expect(humanAge(now - 3 * 3600, now)).toBe('3h ago');
  expect(humanAge(now - 2 * 86400, now)).toBe('2d ago');
});

test('online means a handshake in the last 180 seconds', () => {
  const now = 1_800_000_000;
  expect(isOnline(now - 180, now)).toBe(true);
  expect(isOnline(now - 181, now)).toBe(false);
  expect(isOnline(now, now)).toBe(true);
  expect(isOnline(now + 5, now)).toBe(true); // clock skew
  expect(isOnline(null, now)).toBe(false);
  expect(isOnline(0, now)).toBe(false);
});

test('lastSeen says Online, Never, or how long ago', () => {
  const now = 1_800_000_000;
  expect(lastSeen(now - 60, now)).toBe('Online');
  expect(lastSeen(now - 180, now)).toBe('Online');
  expect(lastSeen(now - 5 * 60, now)).toBe('5m ago');
  expect(lastSeen(null, now)).toBe('Never');
  // The caller knows better than the handshake (lib/presence.ts).
  expect(lastSeen(now - 60, now, false)).toBe('1m ago');
  expect(lastSeen(now - 10, now, false)).toBe('just now');
});

test('shortDate leaves the year out when it is this year', () => {
  const now = Date.parse('2026-12-10T12:00:00Z') / 1000;
  expect(shortDate('2026-12-02T08:00:00Z', now)).toBe('2 Dec');
  expect(shortDate('2025-03-15T08:00:00Z', now)).toBe('15 Mar 2025');
  expect(shortDate('not a date', now)).toBe('not a date');
});

test('endpointHost drops the port', () => {
  expect(endpointHost('vpn.example.com:51820')).toBe('vpn.example.com');
  expect(endpointHost('vpn.example.com')).toBe('vpn.example.com');
  expect(endpointHost('[2001:db8::1]:51820')).toBe('2001:db8::1');
  expect(endpointHost('')).toBe('');
});

test('profileOnline uses the connected list when there is one, else the handshake', () => {
  const now = 1_800_000_000;
  const p = { name: 'phone', last_handshake: now - 30 };
  expect(profileOnline(p, now)).toBe(true);
  expect(profileOnline(p, now, [])).toBe(false);
  expect(profileOnline(p, now, ['phone'])).toBe(true);
  expect(profileOnline({ ...p, last_handshake: now - 600 }, now)).toBe(false);
});
