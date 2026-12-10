// The Profiles page: every VPN profile on this server.
import { Plus } from 'lucide-react';
import { AutoRefresh } from '../components/AutoRefresh';
import { ProfilesTable } from '../components/ProfilesTable';
import { StatusStrip } from '../components/StatusStrip';
import { LinkButton, Notice } from '../components/ui';
import { requireEmail } from '../lib/identity';
import { errorMessage } from '../lib/messages';
import { NAME_PATTERN } from '../lib/names';
import { connectedNow } from '../lib/presence';
import { getStatusOnce } from '../lib/status';
import { listProfiles, type Profile, type VpnStatus } from '../lib/vpnApi';

// Always ask the engine; never serve an old list.
export const dynamic = 'force-dynamic';

type Search = { removed?: string | string[] };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  await requireEmail();
  const { removed } = await searchParams;
  // Only echo something that looks like a profile name.
  const removedName = typeof removed === 'string' && NAME_PATTERN.test(removed) ? removed : null;

  // Taken before asking the engine: presence orders samples by when they were asked for.
  const now = Math.floor(Date.now() / 1000);
  const [list, state] = await Promise.allSettled([listProfiles(), getStatusOnce()]);
  const profiles: Profile[] | null = list.status === 'fulfilled' ? list.value : null;
  const status: VpnStatus | null = state.status === 'fulfilled' ? state.value : null;
  const listError = list.status === 'rejected' ? errorMessage(list.reason) : null;
  const statusError = state.status === 'rejected' ? errorMessage(state.reason) : null;
  const connected = profiles ? connectedNow(profiles, now) : undefined;

  return (
    <main className="page">
      {/* Who's connected and whether the VPN is on, kept current. */}
      <AutoRefresh />
      <header className="page-header">
        <h1 className="page-title">
          Profiles
          {profiles && <span className="count">{profiles.length}</span>}
        </h1>
        {/* An empty list has its own New profile button; one primary action per screen. */}
        {profiles?.length !== 0 && (
          <LinkButton href="/new" icon={Plus}>
            New profile
          </LinkButton>
        )}
      </header>
      {removedName && <Notice tone="success">{`Revoked ${removedName}.`}</Notice>}
      {status && <StatusStrip status={status} profiles={profiles} now={now} connected={connected} />}
      {statusError !== null && <Notice tone="error">{statusError}</Notice>}
      {/* When the engine is down both calls fail the same way: say it once. */}
      {listError !== null && listError !== statusError && <Notice tone="error">{listError}</Notice>}
      {profiles && <ProfilesTable profiles={profiles} now={now} connected={connected} />}
    </main>
  );
}
