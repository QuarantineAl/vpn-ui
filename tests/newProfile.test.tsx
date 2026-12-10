// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Provider } from '@quarantineal/ui';
import { VpnApiError, type Profile } from '../lib/vpnApi';

vi.mock('../lib/leave', () => ({ leaveTo: vi.fn() }));
vi.mock('../lib/identity', () => ({ requireEmail: vi.fn(async () => 'ops@example.com') }));
vi.mock('../lib/vpnApi', async (orig) => ({
  ...(await orig<typeof import('../lib/vpnApi')>()),
  addProfile: vi.fn(),
}));

const { addProfile } = await import('../lib/vpnApi');
const { leaveTo } = await import('../lib/leave');
const { renderToString } = await import('react-dom/server');
const { createProfile } = await import('../app/new/actions');
const { NewProfileForm } = await import('../components/NewProfileForm');
const { ProfileShownOnce } = await import('../components/ProfileShownOnce');

const CONFIG = '[Interface]\nPrivateKey = secret=\nAddress = 10.67.0.9/32\n\n[Peer]\nEndpoint = vpn.example.com:51820\n';
const PROFILE: Profile = {
  name: 'alice',
  kind: 'full',
  address: '10.67.0.9',
  created_at: '2026-12-10T10:00:00Z',
  created_by: 'ops@example.com',
  last_handshake: null,
  rx_bytes: 0,
  tx_bytes: 0,
};

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

beforeEach(() => {
  vi.mocked(addProfile).mockReset();
});
afterEach(cleanup);

// ---- the server action ----

test('sends the signed-in email as `by`', async () => {
  vi.mocked(addProfile).mockResolvedValue({ profile: PROFILE, config: CONFIG });
  await createProfile({ status: 'idle' }, form({ name: 'alice', kind: 'full' }));
  expect(addProfile).toHaveBeenCalledWith('alice', 'full', 'ops@example.com');
});

test('an engine error comes back with what was typed', async () => {
  vi.mocked(addProfile).mockRejectedValue(new VpnApiError('exists', 'a profile named alice already exists'));
  const state = await createProfile({ status: 'idle' }, form({ name: 'alice', kind: 'internet-only' }));
  expect(state).toEqual({
    status: 'error',
    message: 'A profile named alice already exists',
    name: 'alice',
    kind: 'internet-only',
  });
});

test('a missing or unknown kind is refused before calling the engine', async () => {
  const missing = await createProfile({ status: 'idle' }, form({ name: 'alice' }));
  const unknown = await createProfile({ status: 'idle' }, form({ name: 'alice', kind: 'everything' }));
  expect(missing.status).toBe('error');
  expect(unknown.status).toBe('error');
  expect(addProfile).not.toHaveBeenCalled();
});

test('success gives the config and a QR code SVG', async () => {
  vi.mocked(addProfile).mockResolvedValue({ profile: PROFILE, config: CONFIG });
  const state = await createProfile({ status: 'idle' }, form({ name: 'alice', kind: 'full' }));
  expect(state.status).toBe('done');
  if (state.status !== 'done') return;
  expect(state.name).toBe('alice');
  expect(state.config).toBe(CONFIG);
  expect(state.qrSvg.startsWith('<svg')).toBe(true);
});

// ---- the form ----

function showForm() {
  return render(
    <Provider>
      <NewProfileForm />
    </Provider>,
  );
}

test('the form picks internet-only by default', () => {
  showForm();
  expect((screen.getByRole('radio', { name: /internet only/i }) as HTMLInputElement).checked).toBe(true);
  expect((screen.getByRole('radio', { name: /^full/i }) as HTMLInputElement).checked).toBe(false);
});

test('the name field suits phone keyboards', () => {
  showForm();
  const name = screen.getByRole('textbox', { name: /name/i });
  expect(name.getAttribute('autocapitalize')).toBe('none');
  expect(name.getAttribute('autocorrect')).toBe('off');
  expect(name.getAttribute('spellcheck')).toBe('false');
  expect(name.getAttribute('inputmode')).toBe('text');
  screen.getByText('a-z, 0-9 and -, up to 32 characters');
});

test('a bad name is caught before sending', async () => {
  showForm();
  fireEvent.change(screen.getByRole('textbox', { name: /name/i }), { target: { value: 'Alice Laptop' } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Make profile' }));
  });
  expect(screen.getByRole('textbox', { name: /name/i }).getAttribute('aria-invalid')).toBe('true');
  expect(addProfile).not.toHaveBeenCalled();
});

test('on an engine error the form keeps the name and kind and shows the message', async () => {
  vi.mocked(addProfile).mockRejectedValue(new VpnApiError('exists', 'a profile named alice already exists'));
  showForm();
  fireEvent.change(screen.getByRole('textbox', { name: /name/i }), { target: { value: 'alice' } });
  fireEvent.click(screen.getByRole('radio', { name: /^full/i }));
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Make profile' }));
  });
  await screen.findByText('A profile named alice already exists');
  expect((screen.getByRole('textbox', { name: /name/i }) as HTMLInputElement).value).toBe('alice');
  expect((screen.getByRole('radio', { name: /^full/i }) as HTMLInputElement).checked).toBe(true);
});

test('on success the form is replaced by the profile, shown once', async () => {
  vi.mocked(addProfile).mockResolvedValue({ profile: PROFILE, config: CONFIG });
  URL.createObjectURL = vi.fn(() => 'blob:fake');
  URL.revokeObjectURL = vi.fn();
  showForm();
  fireEvent.change(screen.getByRole('textbox', { name: /name/i }), { target: { value: 'alice' } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Make profile' }));
  });
  await screen.findByText('This is the only time this profile is shown.');
  expect(screen.queryByRole('textbox', { name: /name/i })).toBeNull();
});

// ---- shown once ----

function showOnce() {
  URL.createObjectURL = vi.fn(() => 'blob:fake');
  URL.revokeObjectURL = vi.fn();
  return render(
    <Provider>
      <ProfileShownOnce name="alice" config={CONFIG} qrSvg="<svg></svg>" />
    </Provider>,
  );
}


test('ProfileShownOnce shows the QR, the text and a download', async () => {
  let blob: Blob | undefined;
  URL.createObjectURL = vi.fn((b: Blob) => {
    blob = b;
    return 'blob:fake';
  });
  URL.revokeObjectURL = vi.fn();
  const { container } = render(
    <Provider>
      <ProfileShownOnce name="alice" config={CONFIG} qrSvg='<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>' />
    </Provider>,
  );
  expect(screen.getByRole('img', { name: /QR code/ }).querySelector('svg')).not.toBeNull();
  expect(container.querySelector('pre')?.textContent).toBe(CONFIG);
  // The key stays out of sight until someone asks for it.
  expect(container.querySelector('details')?.open).toBe(false);
  expect(container.querySelector('details pre')).not.toBeNull();
  const download = screen.getByRole('link', { name: /Download alice\.conf/ });
  expect(download.getAttribute('download')).toBe('alice.conf');
  await waitFor(() => expect(download.getAttribute('href')).toBe('blob:fake'));
  expect(await blob!.text()).toBe(CONFIG);
});

test('ProfileShownOnce says it is shown only once', () => {
  URL.createObjectURL = vi.fn(() => 'blob:fake');
  URL.revokeObjectURL = vi.fn();
  render(
    <Provider>
      <ProfileShownOnce name="alice" config={CONFIG} qrSvg="<svg></svg>" />
    </Provider>,
  );
  screen.getByText('This is the only time this profile is shown.');
  screen.getByRole('heading', { name: 'alice is ready' });
});

test('ProfileShownOnce explains how to set it up', () => {
  showOnce();
  screen.getByRole('heading', { name: 'Set it up' });
  const install = screen.getByRole('link', { name: /WireGuard/ });
  expect(install.getAttribute('href')).toBe('https://www.wireguard.com/install/');
  // Leaving this page wipes the profile, so the install page opens in a new tab.
  expect(install.getAttribute('target')).toBe('_blank');
  screen.getByText('Turn the tunnel on.');
  screen.getByText('Scan with the WireGuard app');
});

test('Copy text copies the profile, says Copied, then goes back', async () => {
  vi.useFakeTimers();
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  try {
    showOnce();
    const button = screen.getByRole('button', { name: 'Copy text' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(writeText).toHaveBeenCalledWith(CONFIG);
    expect(button.getAttribute('data-state')).toBe('copied');
    expect(button.textContent).toContain('Copied');
    // Announced through a live region, not only the button's label.
    expect(screen.getAllByRole('status').some((el) => el.textContent?.startsWith('Copied'))).toBe(true);
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(button.getAttribute('data-state')).toBe('idle');
    expect(button.textContent).toContain('Copy text');
  } finally {
    vi.useRealTimers();
  }
});

test('Copy text says so when the clipboard refuses', async () => {
  const writeText = vi.fn(async () => {
    throw new Error('denied');
  });
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  showOnce();
  const button = screen.getByRole('button', { name: 'Copy text' });
  await act(async () => {
    fireEvent.click(button);
  });
  expect(button.getAttribute('data-state')).toBe('failed');
  expect(button.textContent).toContain('Copy failed');
});

test('ProfileShownOnce links back to the list', () => {
  URL.createObjectURL = vi.fn(() => 'blob:fake');
  URL.revokeObjectURL = vi.fn();
  render(
    <Provider>
      <ProfileShownOnce name="alice" config={CONFIG} qrSvg="<svg></svg>" />
    </Provider>,
  );
  expect(screen.getByRole('link', { name: 'Back to profiles' }).getAttribute('href')).toBe('/');
});

// ---- the key must not come back ----

test('Back to profiles replaces the history entry, so Back cannot return to it', () => {
  showOnce();
  const back = screen.getByRole('link', { name: 'Back to profiles' });
  const click = new MouseEvent('click', { bubbles: true, cancelable: true });
  act(() => {
    back.dispatchEvent(click);
  });
  expect(click.defaultPrevented).toBe(true);
  expect(leaveTo).toHaveBeenCalledWith('/');
});

test('a page restored from the back/forward cache no longer shows the profile', () => {
  const { container } = showOnce();
  expect(container.querySelector('pre')?.textContent).toBe(CONFIG);
  act(() => {
    const ev = new Event('pageshow') as PageTransitionEvent;
    Object.defineProperty(ev, 'persisted', { value: true });
    window.dispatchEvent(ev);
  });
  expect(container.querySelector('pre')).toBeNull();
  expect(container.textContent).not.toContain('PrivateKey');
  expect(screen.queryByRole('link', { name: /Download/ })).toBeNull();
  expect(screen.queryByRole('button', { name: /Copy/ })).toBeNull();
});

test('leaving the page clears the profile first', () => {
  const { container } = showOnce();
  act(() => {
    window.dispatchEvent(new Event('pagehide'));
  });
  expect(container.textContent).not.toContain('PrivateKey');
});

test('without JavaScript there is no dead Download link', () => {
  const html = renderToString(
    <Provider>
      <ProfileShownOnce name="alice" config={CONFIG} qrSvg="<svg></svg>" />
    </Provider>,
  );
  expect(html).toContain('PrivateKey');
  expect(html).not.toContain('Download alice.conf');
  expect(html).not.toContain('download=');
  expect(html).not.toContain('Copy text');
});
