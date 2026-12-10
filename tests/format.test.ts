import { expect, test } from 'vitest';
import { humanAge, humanBytes } from '../lib/format';

test('humanBytes uses the same steps as the CLI', () => {
  expect(humanBytes(0)).toBe('0B');
  expect(humanBytes(512)).toBe('512B');
  expect(humanBytes(1024)).toBe('1KiB');
  expect(humanBytes(29 * 1024)).toBe('29KiB');
  expect(humanBytes(1.5 * 1024 * 1024)).toBe('1.5MiB');
});

test('humanBytes copes with big and odd numbers', () => {
  expect(humanBytes(3 * 1024 ** 4)).toBe('3TiB');
  expect(humanBytes(-5)).toBe('0B');
  expect(humanBytes(Number.NaN)).toBe('0B');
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
