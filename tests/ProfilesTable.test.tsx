// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Provider } from '@quarantineal/ui';
import { ProfilesTable } from '../components/ProfilesTable';
import type { Profile } from '../lib/vpnApi';

afterEach(cleanup);

const NOW = 1_800_000_000;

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
  address: '10.67.128.2',
  created_at: '2026-12-02T08:00:00Z',
  created_by: 'bob@example.com',
  last_handshake: null,
  rx_bytes: 0,
  tx_bytes: 512,
};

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
  r.getByText('full');
  r.getByText('10.67.0.2');
  r.getByText('2026-12-01');
  r.getByText('by ops@example.com');
  r.getByText('5m ago');
  r.getByText('29KiB');
  r.getByText('1.5MiB');

  const r2 = within(screen.getByRole('row', { name: /bob-phone/ }));
  r2.getByText('internet-only');
  r2.getByText('never');
  r2.getByText('0B');
  r2.getByText('512B');
});

test('each row links to its revoke page', () => {
  show([alice, bob]);
  expect(screen.getByRole('link', { name: 'Revoke alice-laptop' }).getAttribute('href')).toBe('/revoke/alice-laptop');
  expect(screen.getByRole('link', { name: 'Revoke bob-phone' }).getAttribute('href')).toBe('/revoke/bob-phone');
});

test('an empty list says so and links to /new', () => {
  show([]);
  screen.getByText('No profiles yet');
  expect(screen.queryByRole('table')).toBeNull();
  const links = screen.getAllByRole('link');
  expect(links.some((a) => a.getAttribute('href') === '/new')).toBe(true);
});

test('the list is not a tab stop when nothing scrolls', () => {
  show([alice]);
  expect(screen.getByRole('region').hasAttribute('tabindex')).toBe(false);
});
