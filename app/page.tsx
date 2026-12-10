// The Profiles page: every VPN profile on this server.
import { ProfilesTable } from '../components/ProfilesTable';
import { LinkButton, Muted, Notice, PageHeader } from '../components/ui';
import { requireEmail } from '../lib/identity';
import { errorMessage } from '../lib/messages';
import { NAME_PATTERN } from '../lib/names';
import { listProfiles, type Profile } from '../lib/vpnApi';

// Always ask the engine; never serve an old list.
export const dynamic = 'force-dynamic';

type Search = { removed?: string | string[] };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const email = await requireEmail();
  const { removed } = await searchParams;
  // Only echo something that looks like a profile name.
  const removedName = typeof removed === 'string' && NAME_PATTERN.test(removed) ? removed : null;

  let profiles: Profile[] | null = null;
  let error: string | null = null;
  try {
    profiles = await listProfiles();
  } catch (err) {
    error = errorMessage(err);
  }

  return (
    <main className="page">
      <PageHeader title="VPN profiles" action={<LinkButton href="/new">New profile</LinkButton>}>
        <Muted>Signed in as {email}</Muted>
      </PageHeader>
      {removedName && <Notice tone="success">{`Revoked ${removedName}.`}</Notice>}
      {error !== null && <Notice tone="error">{error}</Notice>}
      {profiles && <ProfilesTable profiles={profiles} now={Math.floor(Date.now() / 1000)} />}
    </main>
  );
}
