import { expect, test } from 'vitest';
import { IDLE_SECONDS, Presence } from '../lib/presence';
import type { Profile } from '../lib/vpnApi';

const NOW = 1_800_000_000;
const phone = (rx: number, handshakeAgo: number | null): Profile => ({
  name: 'phone',
  kind: 'internet-only',
  address: '10.67.0.128',
  created_at: '2026-12-10T12:00:00Z',
  created_by: 'ops@example.com',
  last_handshake: handshakeAgo === null ? null : NOW - handshakeAgo,
  rx_bytes: rx,
  tx_bytes: 0,
});

test('a recent handshake counts as connected the first time we see a device', () => {
  const p = new Presence();
  p.observe([phone(100, 30)], NOW);
  expect(p.connected(phone(100, 30), NOW)).toBe(true);
});

test('a device that keeps sending stays connected', () => {
  const p = new Presence();
  p.observe([phone(100, 30)], NOW);
  p.observe([phone(132, 30)], NOW + 25);
  p.observe([phone(164, 30)], NOW + 50);
  expect(p.connected(phone(164, 30), NOW + 60)).toBe(true);
});

test('a device that went quiet is not connected, even with a recent handshake', () => {
  const p = new Presence();
  p.observe([phone(100, 10)], NOW);
  // Handshake 10 + 45 = 55 s ago: still "recent", but no bytes for 45 s.
  p.observe([phone(100, 10)], NOW + IDLE_SECONDS);
  expect(p.connected(phone(100, 10), NOW + IDLE_SECONDS)).toBe(false);
  expect(p.connected(phone(100, 10), NOW + IDLE_SECONDS - 1)).toBe(true);
});

test('an old handshake is never connected', () => {
  const p = new Presence();
  p.observe([phone(100, 400)], NOW);
  expect(p.connected(phone(100, 400), NOW)).toBe(false);
  expect(p.connected(phone(0, null), NOW)).toBe(false);
});

test('new bytes after a quiet spell bring it back', () => {
  const p = new Presence();
  p.observe([phone(100, 10)], NOW);
  p.observe([phone(100, 10)], NOW + 60);
  expect(p.connected(phone(100, 10), NOW + 60)).toBe(false);
  p.observe([phone(132, 0)], NOW + 70);
  expect(p.connected(phone(132, 0), NOW + 70)).toBe(true);
});
