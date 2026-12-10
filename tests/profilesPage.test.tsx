// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Provider } from '@quarantineal/ui';
import { VpnApiError } from '../lib/vpnApi';

vi.mock('../lib/identity', () => ({ requireEmail: vi.fn(async () => 'ops@example.com') }));
// The page keeps itself current with router.refresh(); there's no app router here.
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../lib/vpnApi', async (orig) => ({
  ...(await orig<typeof import('../lib/vpnApi')>()),
  listProfiles: vi.fn(),
  getStatus: vi.fn(),
}));

const { listProfiles, getStatus } = await import('../lib/vpnApi');
const { default: Home } = await import('../app/page');

const UP = { interface: 'wg0', up: true, endpoint: 'vpn.example.com:51820', public_key: 'k' };

beforeEach(() => {
  vi.mocked(getStatus).mockReset().mockResolvedValue(UP);
});
afterEach(() => {
  cleanup();
  vi.mocked(listProfiles).mockReset();
});

async function show(search: Record<string, string> = {}) {
  render(<Provider>{await Home({ searchParams: Promise.resolve(search) })}</Provider>);
}

test('the engine being down gets a clear message, once', async () => {
  vi.mocked(listProfiles).mockRejectedValue(new VpnApiError('unavailable', "The VPN service isn't answering."));
  vi.mocked(getStatus).mockRejectedValue(new VpnApiError('unavailable', "The VPN service isn't answering."));
  await show();
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  screen.getByText(/The VPN service isn't answering\. Check that the VPN is installed and up on the server/);
  screen.getByText('quarantine vpn up');
});

test('other errors show their own message', async () => {
  vi.mocked(listProfiles).mockRejectedValue(new VpnApiError('busy', 'try again in a moment'));
  await show();
  screen.getByText('Try again in a moment');
});

test('?removed=<name> says it was revoked', async () => {
  vi.mocked(listProfiles).mockResolvedValue([]);
  await show({ removed: 'alice-laptop' });
  screen.getByText('Revoked alice-laptop.');
});

test('a weird ?removed= value is not echoed', async () => {
  vi.mocked(listProfiles).mockResolvedValue([]);
  await show({ removed: 'Go to evil.example' });
  expect(screen.queryByText(/evil/)).toBeNull();
});

test('has a New profile button', async () => {
  vi.mocked(listProfiles).mockResolvedValue([]);
  await show();
  const links = screen.getAllByRole('link', { name: 'New profile' });
  expect(links).toHaveLength(1); // one primary action, even when the list is empty
  expect(links[0].getAttribute('href')).toBe('/new');
});

test('the header counts the profiles and the status strip shows the VPN state', async () => {
  vi.mocked(listProfiles).mockResolvedValue([
    { name: 'a', kind: 'full', address: '10.67.0.2', created_at: '2026-12-01T10:00:00Z', created_by: 'x@y.z', last_handshake: null, rx_bytes: 0, tx_bytes: 0 },
  ]);
  await show();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Profiles1');
  screen.getByText('VPN on');
  screen.getByText('vpn.example.com:51820');
});

test('if only the status fails, its message shows instead of the strip', async () => {
  vi.mocked(listProfiles).mockResolvedValue([]);
  vi.mocked(getStatus).mockRejectedValue(new VpnApiError('busy', 'try again in a moment'));
  await show();
  screen.getByText('Try again in a moment');
  expect(screen.queryByText('VPN on')).toBeNull();
});
