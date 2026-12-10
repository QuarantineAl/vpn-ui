'use client';
// A profile's kind and address, for the revoke confirm page.
import { Badge, Card } from '@quarantineal/ui';
import type { Profile } from '../lib/vpnApi';

export function ProfileSummary({ profile }: { profile: Profile }) {
  return (
    <Card padding="$4">
      <dl className="summary">
        <div>
          <dt>Kind</dt>
          <dd>
            <Badge>{profile.kind}</Badge>
          </dd>
        </div>
        <div>
          <dt>Address</dt>
          <dd className="mono">{profile.address}</dd>
        </div>
      </dl>
    </Card>
  );
}
