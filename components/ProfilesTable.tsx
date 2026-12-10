'use client';
// The profile list. A real <table> on wide screens; under 640 px the CSS
// (app/globals.css, "profiles") turns each row into a card with the same fields.
import { useEffect, useRef, useState } from 'react';
import { Text } from '@quarantineal/ui';
import { humanAge, humanBytes } from '../lib/format';
import type { Profile } from '../lib/vpnApi';
import { KindBadge, LinkButton } from './ui';

export function ProfilesTable({
  profiles,
  // Unix seconds. The page passes it so the server and browser agree on "5m ago".
  now = Math.floor(Date.now() / 1000),
}: {
  profiles: Profile[];
  now?: number;
}) {
  const scrolls = useScrollsSideways();

  if (profiles.length === 0) {
    return (
      <div className="empty">
        <Text variant="headingMd" render="p" margin={0}>
          No profiles yet
        </Text>
        <Text variant="bodySm" render="p" margin={0}>
          Make one for each device that should use the VPN.
        </Text>
        <LinkButton href="/new" variant="secondary">
          Make the first profile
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
            <th scope="col" className="num">In</th>
            <th scope="col" className="num">Out</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {profiles.map((p) => (
            <tr key={p.name}>
              <th scope="row" className="name">
                {p.name}
              </th>
              <td data-label="Kind">
                <KindBadge kind={p.kind} />
              </td>
              <td data-label="Address" className="mono">
                {p.address}
              </td>
              <td data-label="Created">
                <span className="nowrap">{p.created_at.slice(0, 10)}</span>
                <span className="muted by">
                  by <span className="email">{p.created_by}</span>
                </span>
              </td>
              <td data-label="Last seen">{humanAge(p.last_handshake, now)}</td>
              <td data-label="In" className="num">
                {humanBytes(p.rx_bytes)}
              </td>
              <td data-label="Out" className="num">
                {humanBytes(p.tx_bytes)}
              </td>
              <td className="actions">
                <LinkButton href={`/revoke/${encodeURIComponent(p.name)}`} variant="secondary" label={`Revoke ${p.name}`}>
                  Revoke
                </LinkButton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
