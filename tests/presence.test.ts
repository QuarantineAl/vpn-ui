import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Profile } from '../lib/vpnApi';

// lib/presence keeps one tracker per process on globalThis; start each test clean.
type Mod = typeof import('../lib/presence');
let mod: Mod;
beforeEach(async () => {
  delete (globalThis as { __vpnPresence?: unknown }).__vpnPresence;
  vi.resetModules();
  mod = await import('../lib/presence');
});
afterEach(() => {
  vi.useRealTimers();
});

const NOW = 1_800_000_000;
const phone = (rx: number, handshakeAt: number | null, name = 'phone'): Profile => ({
  name,
  kind: 'internet-only',
  address: '10.67.0.128',
  created_at: '2026-12-10T12:00:00Z',
  created_by: 'ops@example.com',
  last_handshake: handshakeAt,
  rx_bytes: rx,
  tx_bytes: 0,
});

// ---- the rule ----

test('a recent handshake gets the benefit of the doubt the first time we see a device', () => {
  const p = new mod.Presence();
  expect(p.connected(phone(100, NOW - 30), NOW)).toBe(true);
  p.observe([phone(100, NOW - 30)], NOW);
  expect(p.connected(phone(100, NOW - 30), NOW)).toBe(true);
});

test('a device that keeps sending stays connected', () => {
  const p = new mod.Presence();
  for (let t = 0, rx = 100; t <= 300; t += 25, rx += 32) {
    p.observe([phone(rx, NOW + t - 60)], NOW + t);
    expect(p.connected(phone(rx, NOW + t - 60), NOW + t)).toBe(true);
  }
});

test('one lost keepalive (a 50 s gap) does not flip it to offline', () => {
  const p = new mod.Presence();
  p.observe([phone(100, NOW)], NOW);
  p.observe([phone(100, NOW)], NOW + 50);
  expect(p.connected(phone(100, NOW), NOW + 50)).toBe(true);
});

test('a device that went quiet is offline after IDLE_SECONDS, even with a recent handshake', () => {
  const p = new mod.Presence();
  const h = NOW - 10;
  p.observe([phone(100, h)], NOW);
  p.observe([phone(100, h)], NOW + mod.IDLE_SECONDS - 1);
  expect(p.connected(phone(100, h), NOW + mod.IDLE_SECONDS - 1)).toBe(true);
  p.observe([phone(100, h)], NOW + mod.IDLE_SECONDS);
  expect(p.connected(phone(100, h), NOW + mod.IDLE_SECONDS)).toBe(false);
});

test('an old handshake, or none, is never connected', () => {
  const p = new mod.Presence();
  p.observe([phone(100, NOW - 400), phone(0, null, 'never')], NOW);
  expect(p.connected(phone(100, NOW - 400), NOW)).toBe(false);
  expect(p.connected(phone(0, null, 'never'), NOW)).toBe(false);
});

test('new bytes after a quiet spell bring it back', () => {
  const p = new mod.Presence();
  p.observe([phone(100, NOW)], NOW);
  p.observe([phone(100, NOW)], NOW + 80);
  expect(p.connected(phone(100, NOW), NOW + 80)).toBe(false);
  p.observe([phone(132, NOW + 85)], NOW + 90);
  expect(p.connected(phone(132, NOW + 85), NOW + 90)).toBe(true);
});

test('a reply that was asked for earlier than the last one is ignored', () => {
  const p = new mod.Presence();
  p.observe([phone(100, NOW)], NOW);
  p.observe([phone(100, NOW)], NOW + 80);
  // A slow reply from NOW + 30 with an older, lower count must not look like activity.
  p.observe([phone(90, NOW)], NOW + 30);
  expect(p.connected(phone(100, NOW), NOW + 80)).toBe(false);
});

test('a counter that went down (profile made again) starts over', () => {
  const p = new mod.Presence();
  p.observe([phone(5000, NOW)], NOW);
  p.observe([phone(5000, NOW)], NOW + 80);
  p.observe([phone(32, NOW + 85)], NOW + 90);
  expect(p.connected(phone(32, NOW + 85), NOW + 90)).toBe(true);
});

test('revoked profiles are forgotten', () => {
  const p = new mod.Presence();
  p.observe([phone(100, NOW)], NOW);
  p.observe([phone(100, NOW)], NOW + 80);
  p.observe([], NOW + 90);
  // Made again with the same counter: a fresh start, not "quiet since NOW".
  p.observe([phone(100, NOW + 95)], NOW + 100);
  expect(p.connected(phone(100, NOW + 95), NOW + 100)).toBe(true);
});

// ---- the poller ----

test('the poller samples right away and every POLL_MS, never overlapping', async () => {
  vi.useFakeTimers();
  let calls = 0;
  let inFlight = 0;
  let maxInFlight = 0;
  const list = vi.fn(async () => {
    calls++;
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((r) => setTimeout(r, mod.POLL_MS * 2)); // a slow engine
    inFlight--;
    return [];
  });
  mod.startPresence(list);
  mod.startPresence(list); // a second start is a no-op
  expect(calls).toBe(1);
  await vi.advanceTimersByTimeAsync(mod.POLL_MS * 3 + 1);
  expect(calls).toBe(2);
  expect(maxInFlight).toBe(1);
});

test('the poller keeps going when the engine fails', async () => {
  vi.useFakeTimers();
  const list = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue([]);
  mod.startPresence(list);
  await vi.advanceTimersByTimeAsync(mod.POLL_MS * 2 + 1);
  expect(list).toHaveBeenCalledTimes(3);
});

// The reported bug: disconnect, then open the page. The poller has been
// watching all along, so the first load already shows it offline.
test('the first page load after a disconnect shows the device offline', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW * 1000);
  const handshake = NOW - 30;
  const list = vi.fn(async () => [phone(100, handshake)]); // rx stopped at 100
  mod.startPresence(list);
  await vi.advanceTimersByTimeAsync(mod.IDLE_SECONDS * 1000);
  const at = Math.floor(Date.now() / 1000);
  expect(at - handshake).toBeLessThan(180); // the handshake alone would still say Online
  expect(mod.connectedNow([phone(100, handshake)], at)).toEqual([]);
});
