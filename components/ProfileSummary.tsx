// A profile at a glance, for the revoke confirm page.
import { lastSeen } from '../lib/format';
import type { Profile } from '../lib/vpnApi';
import { KindPill } from './ui';

export function ProfileSummary({ profile, now, online }: { profile: Profile; now: number; online?: boolean }) {
  return (
    <dl className="summary">
      <div>
        <dt>Kind</dt>
        <dd>
          <KindPill kind={profile.kind} />
        </dd>
      </div>
      <div>
        <dt>Address</dt>
        <dd className="mono">{profile.address}</dd>
      </div>
      <div>
        <dt>Created by</dt>
        <dd className="email">{profile.created_by}</dd>
      </div>
      <div>
        <dt>Last seen</dt>
        <dd>{lastSeen(profile.last_handshake, now, online)}</dd>
      </div>
    </dl>
  );
}
