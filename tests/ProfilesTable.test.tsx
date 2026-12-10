// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Provider } from '@quarantineal/ui';
import { ProfilesTable } from '../components/ProfilesTable';
import { StatusStrip } from '../components/StatusStrip';
import type { Profile, VpnStatus } from '../lib/vpnApi';

afterEach(cleanup);

const NOW = Date.parse('2026-12-10T12:00:00Z') / 1000;

const alice: Profile = {
  name: 'alice-laptop',
  kind: 'full',
  address: '10.67.0.2',
  created_at: '2026-12-01T10:00:00Z',
  created_by: 'ops@example.com',
  last_handshake: NOW - 5 * 60,
  rx_bytes: 29 * 1024,
  tx_bytes: 1.5 * 1024 * 1024,
};
const bob: Profile = {
  name: 'bob-phone',
  kind: 'internet-only',
  address: '10.67.0.128',
  created_at: '2026-12-02T08:00:00Z',
  created_by: 'bob@example.com',
  last_handshake: null,
  rx_bytes: 0,
  tx_bytes: 512,
};
const carol: Profile = { ...bob, name: 'carol-phone', last_handshake: NOW - 30 };

function show(profiles: Profile[]) {
  return render(
    <Provider>
      <ProfilesTable profiles={profiles} now={NOW} />
    </Provider>,
  );
}

test('each row shows every field', () => {
  show([alice, bob]);
  const row = screen.getByRole('row', { name: /alice-laptop/ });
  const r = within(row);
  r.getByText('alice-laptop');
  r.getByText('Full');
  r.getByText('10.67.0.2');
  r.getByText('1 Dec');
  r.getByText('ops@example.com');
  r.getByText('5m ago');
  r.getByText('29 KiB');
  r.getByText('1.5 MiB');

  const r2 = within(screen.getByRole('row', { name: /bob-phone/ }));
  r2.getByText('Internet only');
  r2.getByText('Never');
  r2.getByText('0 B');
  r2.getByText('512 B');
});

test('no uppercase or tracked labels: headers are sentence case', () => {
  show([alice]);
  const headers = screen.getAllByRole('columnheader').map((th) => th.textContent);
  expect(headers).toEqual(['Name', 'Kind', 'Address', 'Created', 'Last seen', 'Traffic', 'Actions']);
});

test('a recent handshake shows Online', () => {
  show([carol]);
  const r = within(screen.getByRole('row', { name: /carol-phone/ }));
  r.getByText('Online');
  expect(r.queryByText('Never')).toBeNull();
});

test('a device that went quiet is not Online, even with a recent handshake', () => {
  render(
    <Provider>
      <ProfilesTable profiles={[carol]} now={NOW} connected={[]} />
    </Provider>,
  );
  const r = within(screen.getByRole('row', { name: /carol-phone/ }));
  expect(r.queryByText('Online')).toBeNull();
  r.getByText('just now');
});

test('each row links to its revoke page', () => {
  show([alice, bob]);
  expect(screen.getByRole('link', { name: 'Revoke alice-laptop' }).getAttribute('href')).toBe('/revoke/alice-laptop');
  expect(screen.getByRole('link', { name: 'Revoke bob-phone' }).getAttribute('href')).toBe('/revoke/bob-phone');
});

test('an empty list teaches what a profile is and links to /new', () => {
  show([]);
  screen.getByText('No profiles yet');
  screen.getByText(/A profile lets one device, like a laptop or phone, connect to this VPN\./);
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.getByRole('link', { name: 'New profile' }).getAttribute('href')).toBe('/new');
});

test('the list is not a tab stop when nothing scrolls', () => {
  show([alice]);
  expect(screen.getByRole('region').hasAttribute('tabindex')).toBe(false);
});

// ---- the status strip ----

const UP: VpnStatus = { interface: 'wg0', up: true, endpoint: 'vpn.example.com:51820', public_key: 'k' };

function strip(status: VpnStatus, profiles: Profile[] | null) {
  return render(<StatusStrip status={status} profiles={profiles} now={NOW} />).container;
}

test('the status strip says the VPN is on, who is connected, and the endpoint', () => {
  const box = strip(UP, [alice, bob, carol]);
  const text = box.textContent?.replace(/\s+/g, ' ');
  expect(text).toContain('VPN on');
  expect(text).toContain('1 connected now'); // only carol: alice was 5 minutes ago
  expect(text).toContain('3 profiles');
  expect(text).toContain('vpn.example.com:51820');
});

test('the status strip counts the connected list when it has one', () => {
  const box = render(<StatusStrip status={UP} profiles={[alice, carol]} now={NOW} connected={[]} />).container;
  expect(box.textContent).toContain('0 connected now');
});

test('the status strip counts in the singular', () => {
  const text = strip(UP, [carol]).textContent;
  expect(text).toContain('1 profile');
  expect(text).not.toContain('1 profiles');
});

test('the status strip says when the VPN is off', () => {
  const text = strip({ ...UP, up: false }, [alice]).textContent;
  expect(text).toContain('VPN off');
  expect(text).toContain("Profiles can't connect");
  expect(text).not.toContain('VPN on');
});

test('the status strip leaves the counts out when the list failed', () => {
  const text = strip(UP, null).textContent;
  expect(text).toContain('VPN on');
  expect(text).not.toContain('connected now');
});
