import { NextRequest } from 'next/server';
import { expect, test, vi } from 'vitest';

const headersMock = vi.fn();
vi.mock('next/headers', () => ({ headers: () => headersMock() }));

import { currentEmail, requireEmail } from '../lib/identity';
import { proxy } from '../proxy';

const withEmail = (value: string) => new Headers({ 'x-forwarded-email': value });
// Headers refuses control characters, so fake one to test them.
const fake = (value: string) => ({ get: () => value }) as unknown as Headers;

test('currentEmail reads x-forwarded-email', () => {
  expect(currentEmail(withEmail('a@b.test'))).toBe('a@b.test');
});

test('currentEmail rejects a missing or empty header', () => {
  expect(currentEmail(new Headers())).toBeNull();
  expect(currentEmail(fake(''))).toBeNull();
});

test('currentEmail rejects a value without @', () => {
  expect(currentEmail(withEmail('nobody'))).toBeNull();
});

test('currentEmail rejects a value longer than 254 characters', () => {
  const long = 'a'.repeat(250) + '@b.test';
  expect(currentEmail(withEmail(long))).toBeNull();
  const ok = 'a'.repeat(242) + '@b.test'; // exactly 254
  expect(currentEmail(withEmail(ok))).toBe(ok);
});

test('currentEmail rejects newlines and other control characters', () => {
  expect(currentEmail(fake('a@b.test\nX-Evil: 1'))).toBeNull();
  expect(currentEmail(fake('a@b.test\r'))).toBeNull();
  expect(currentEmail(fake('a\u0000@b.test'))).toBeNull();
  expect(currentEmail(fake('a@b.test\u007f'))).toBeNull();
});

test('requireEmail returns the email from the request headers', async () => {
  headersMock.mockResolvedValue(withEmail('a@b.test'));
  expect(await requireEmail()).toBe('a@b.test');
});

test('requireEmail throws when the email is missing', async () => {
  headersMock.mockResolvedValue(new Headers());
  await expect(requireEmail()).rejects.toThrow();
});

const req = (path: string, email?: string) =>
  new NextRequest(`http://vpn.test${path}`, {
    headers: email ? { 'x-forwarded-email': email } : {},
  });

test('proxy answers 403 for / and /new without the header', async () => {
  for (const path of ['/', '/new']) {
    const res = proxy(req(path));
    expect(res.status).toBe(403);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const html = await res.text();
    expect(html).toContain("You don't have access");
    expect(html).toContain('vpn-ui:admin');
    expect(html).toContain('href="/oauth2/sign_out"');
    expect(html).toContain('prefers-color-scheme:dark'); // follows the browser's dark setting
  }
});

test('proxy answers 403 for a malformed header', () => {
  expect(proxy(req('/', 'nobody')).status).toBe(403);
});

test('proxy passes /healthz without the header', () => {
  const res = proxy(req('/healthz'));
  expect(res.status).toBe(200);
  expect(res.headers.get('x-middleware-next')).toBe('1');
});

test('proxy passes / with a valid header', () => {
  const res = proxy(req('/', 'a@b.test'));
  expect(res.status).toBe(200);
  expect(res.headers.get('x-middleware-next')).toBe('1');
});
