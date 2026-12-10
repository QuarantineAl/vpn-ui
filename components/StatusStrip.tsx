// One line under the Profiles header: is the VPN up, who is connected now,
// how many profiles, and the address devices connect to.
import type { ReactNode } from 'react';
import { isOnline } from '../lib/format';
import type { Profile, VpnStatus } from '../lib/vpnApi';
import { Dot } from './ui';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function StatusStrip({
  status,
  profiles,
  now,
  connected,
}: {
  status: VpnStatus;
  profiles: Profile[] | null;
  now: number;
  // Names of the profiles connected now; without it, go by the handshake.
  connected?: string[];
}) {
  const items: ReactNode[] = [];
  if (profiles) {
    const count = connected ? connected.length : profiles.filter((p) => isOnline(p.last_handshake, now)).length;
    items.push(`${count} connected now`, plural(profiles.length, 'profile', 'profiles'));
  }
  if (status.endpoint) items.push(<code key="endpoint">{status.endpoint}</code>);

  return (
    <section className="status-strip" aria-label="VPN status">
      <p className="status-line">
        <span className="status-item status-state">
          <Dot tone={status.up ? 'success' : 'danger'} />
          {status.up ? 'VPN on' : 'VPN off'}
        </span>
        {items.map((item, i) => (
          <span key={i} className="status-item">
            <span className="status-sep" aria-hidden="true">
              ·
            </span>
            {item}
          </span>
        ))}
      </p>
      {!status.up && <p className="status-off">Profiles can&apos;t connect until it&apos;s back up.</p>}
    </section>
  );
}
