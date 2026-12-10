// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Provider } from '@quarantineal/ui';
import { VpnApiError, type Profile } from '../lib/vpnApi';

vi.mock('../lib/identity', () => ({ requireEmail: vi.fn(async () => 'ops@example.com') }));
vi.mock('../lib/vpnApi', async (orig) => ({
  ...(await orig<typeof import('../lib/vpnApi')>()),
  listProfiles: vi.fn(),
  removeProfile: vi.fn(),
}));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

const { listProfiles, removeProfile } = await import('../lib/vpnApi');
const { redirect } = await import('next/navigation');
const { revokeProfile } = await import('../app/revoke/[name]/actions');
const { default: RevokePage } = await import('../app/revoke/[name]/page');

const alice: Profile = {
  name: 'alice',
  kind: 'full',
  address: '10.67.0.9',
  created_at: '2026-12-10T10:00:00Z',
  created_by: 'ops@example.com',
  last_handshake: null,
  rx_bytes: 0,
  tx_bytes: 0,
};

beforeEach(() => {
  vi.mocked(listProfiles).mockReset().mockResolvedValue([alice]);
  vi.mocked(removeProfile).mockReset();
  vi.mocked(redirect).mockReset();
});
afterEach(cleanup);

async function show(name: string) {
  render(<Provider>{await RevokePage({ params: Promise.resolve({ name }) })}</Provider>);
}

test('the confirm page names the profile and says what happens', async () => {
  await show('alice');
  screen.getByRole('heading', { name: 'Revoke alice?' });
  screen.getByText('Full');
  screen.getByText('10.67.0.9');
  screen.getByText('ops@example.com');
  screen.getByText('Never');
  screen.getByText("Devices using it lose access right away. This can't be undone.");
  expect(screen.getByRole('link', { name: 'Profiles' }).getAttribute('href')).toBe('/');
  screen.getByRole('button', { name: 'Revoke' });
  expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('/');
});

test('the confirm page does not call a device that went quiet Online', async () => {
  const { connectedNow } = await import('../lib/presence');
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    const seen = Math.floor(Date.now() / 1000) + 1000; // later than any earlier test's sample
    vi.setSystemTime((seen + 100) * 1000);
    const quiet = { ...alice, last_handshake: seen + 80, rx_bytes: 500 };
    vi.mocked(listProfiles).mockResolvedValue([quiet]);
    connectedNow([quiet], seen); // seen 100 s ago, no bytes since
    await show('alice');
    expect(screen.queryByText('Online')).toBeNull();
    screen.getByText('just now');
  } finally {
    vi.useRealTimers();
  }
});

test('an unknown name says so', async () => {
  await show('bob');
  screen.getByText('No profile named bob');
  expect(screen.queryByRole('button', { name: 'Revoke' })).toBeNull();
});

test('something that is not a profile name is not echoed', async () => {
  await show('no%20such%3Cb%3E');
  screen.getByText('No profile with that name');
  expect(screen.queryByText(/no such/)).toBeNull();
  expect(listProfiles).not.toHaveBeenCalled();
});

test('the engine being down gets a clear message', async () => {
  vi.mocked(listProfiles).mockRejectedValue(new VpnApiError('unavailable', "The VPN service isn't answering."));
  await show('alice');
  screen.getByText(/The VPN service isn't answering\./);
});

test('success removes the profile as the signed-in person and goes back to the list', async () => {
  vi.mocked(removeProfile).mockResolvedValue();
  await revokeProfile('alice');
  expect(removeProfile).toHaveBeenCalledWith('alice', 'ops@example.com');
  expect(redirect).toHaveBeenCalledWith('/?removed=alice');
});

test('not_found comes back as a message', async () => {
  vi.mocked(removeProfile).mockRejectedValue(new VpnApiError('not_found', 'no profile named alice'));
  expect(await revokeProfile('alice')).toEqual({ message: 'No profile named alice' });
  expect(redirect).not.toHaveBeenCalled();
});

test('the page shows the message when revoking fails', async () => {
  vi.mocked(removeProfile).mockRejectedValue(new VpnApiError('not_found', 'no profile named alice'));
  await show('alice');
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Revoke' }));
  });
  await screen.findByText('No profile named alice');
});
