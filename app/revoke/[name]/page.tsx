// The revoke confirm page: names the profile before anything happens.
import { ProfileSummary } from '../../../components/ProfileSummary';
import { RevokeForm } from '../../../components/RevokeForm';
import { BackLink, Card, LinkButton, Notice } from '../../../components/ui';
import { requireEmail } from '../../../lib/identity';
import { errorMessage } from '../../../lib/messages';
import { NAME_PATTERN } from '../../../lib/names';
import { connectedNow } from '../../../lib/presence';
import { listProfiles, type Profile } from '../../../lib/vpnApi';

export const dynamic = 'force-dynamic';

// Next hands us the name still URL-encoded ("a%20b"); valid names never need it.
function decodeName(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export default async function RevokePage({ params }: { params: Promise<{ name: string }> }) {
  await requireEmail();
  const name = decodeName((await params).name);

  // Anything that isn't a valid name can't be a profile; don't echo it back.
  const validName = NAME_PATTERN.test(name);
  let profile: Profile | undefined;
  let online = false;
  const now = Math.floor(Date.now() / 1000);
  let error: string | null = validName ? null : 'No profile with that name';
  if (validName) {
    try {
      const profiles = await listProfiles();
      profile = profiles.find((p) => p.name === name);
      online = connectedNow(profiles, now).includes(name);
    } catch (err) {
      error = errorMessage(err);
    }
  }

  if (!profile) {
    return (
      <main className="page page-narrow">
        <div className="page-head">
          <BackLink />
        </div>
        <Card className="stack">
          <h1 className="page-title">Revoke a profile</h1>
          <Notice tone="error">{error ?? `No profile named ${name}`}</Notice>
          <div>
            <LinkButton href="/" variant="secondary">
              Back to profiles
            </LinkButton>
          </div>
        </Card>
      </main>
    );
  }

  return (
    <main className="page page-narrow">
      <div className="page-head">
        <BackLink />
      </div>
      <Card className="stack">
        <h1 className="page-title">{`Revoke ${profile.name}?`}</h1>
        <ProfileSummary profile={profile} now={now} online={online} />
        <p>Devices using it lose access right away. This can&apos;t be undone.</p>
        <RevokeForm name={profile.name} />
      </Card>
    </main>
  );
}
