'use client';
// The profile list. A real <table> on wide screens; under 640 px the CSS
// (app/globals.css, "profiles") lays each row out as a short list entry
// with the same cells, so there is one source of data and one markup.
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, KeyRound, Plus } from 'lucide-react';
import { humanBytes, lastSeen, profileOnline, shortDate } from '../lib/format';
import type { Profile } from '../lib/vpnApi';
import { Dot, Icon, KindPill, LinkButton } from './ui';

export function ProfilesTable({
  profiles,
  // Unix seconds. The page passes it so the server and browser agree on "5m ago".
  now = Math.floor(Date.now() / 1000),
  // Names of the profiles connected now (lib/presence.ts); without it, go by the handshake.
  connected,
}: {
  profiles: Profile[];
  now?: number;
  connected?: string[];
}) {
  const scrolls = useScrollsSideways();

  if (profiles.length === 0) {
    return (
      <div className="empty">
        <span className="empty-icon">
          <Icon icon={KeyRound} size={20} />
        </span>
        <h2 className="section-title">No profiles yet</h2>
        <p className="empty-text">
          A profile lets one device, like a laptop or phone, connect to this VPN. Make one for each device.
        </p>
        <LinkButton href="/new" icon={Plus}>
          New profile
        </LinkButton>
      </div>
    );
  }

  return (
    // Keyboard users can scroll it only when there is something to scroll.
    <div
      className="profiles"
      role="region"
      aria-labelledby="profiles-caption"
      ref={scrolls.ref}
      tabIndex={scrolls.value ? 0 : undefined}
    >
      <table>
        <caption id="profiles-caption" className="visually-hidden">
          VPN profiles
        </caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Kind</th>
            <th scope="col">Address</th>
            <th scope="col">Created</th>
            <th scope="col">Last seen</th>
            <th scope="col">Traffic</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {profiles.map((p) => {
            const online = profileOnline(p, now, connected);
            return (
              <tr key={p.name}>
                <th scope="row" className="cell-name">
                  <Dot tone={online ? 'success' : 'off'} />
                  <span className="name">{p.name}</span>
                </th>
                <td className="cell-kind">
                  <KindPill kind={p.kind} />
                </td>
                <td className="cell-address mono">{p.address}</td>
                <td className="cell-created">
                  <span className="phone-only">Created </span>
                  <span className="nowrap">{shortDate(p.created_at, now)}</span>{' '}
                  <span className="by">
                    by <Email value={p.created_by} />
                  </span>
                </td>
                <td className="cell-seen">
                  <span className={online ? 'online' : undefined}>{lastSeen(p.last_handshake, now, online)}</span>
                </td>
                <td className="cell-traffic">
                  <Traffic rx={p.rx_bytes} tx={p.tx_bytes} />
                </td>
                <td className="cell-actions">
                  <LinkButton
                    href={`/revoke/${encodeURIComponent(p.name)}`}
                    variant="quiet-danger"
                    label={`Revoke ${p.name}`}
                    // Each revoke page asks the engine; don't load one per row on every refresh.
                    prefetch={false}
                  >
                    Revoke
                  </LinkButton>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// A long email may wrap after the @ (and only there, unless it must), not mid-word.
function Email({ value }: { value: string }) {
  const at = value.lastIndexOf('@');
  if (at < 0) return <span className="email">{value}</span>;
  return (
    <span className="email">
      {value.slice(0, at + 1)}
      <wbr />
      {value.slice(at + 1)}
    </span>
  );
}

// "↓ 29 KiB ↑ 1.5 MiB": in (received from the device), then out.
function Traffic({ rx, tx }: { rx: number; tx: number }) {
  return (
    <span className="traffic">
      <span className="nowrap">
        <Icon icon={ArrowDown} size={12} />
        <span className="visually-hidden">In </span>
        <span>{humanBytes(rx)}</span>
      </span>{' '}
      <span className="nowrap">
        <Icon icon={ArrowUp} size={12} />
        <span className="visually-hidden">Out </span>
        <span>{humanBytes(tx)}</span>
      </span>
    </span>
  );
}

// True while the element is wider inside than it is on screen.
function useScrollsSideways() {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const check = () => setValue(el.scrollWidth > el.clientWidth);
    const observer = new ResizeObserver(check);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    check();
    return () => observer.disconnect();
  }, []);
  return { ref, value };
}
