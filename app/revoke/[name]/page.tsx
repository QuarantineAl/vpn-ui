// The revoke confirm page: names the profile before anything happens.
import { ProfileSummary } from '../../../components/ProfileSummary';
import { RevokeForm } from '../../../components/RevokeForm';
import { LinkButton, Notice, PageHeader } from '../../../components/ui';
import { requireEmail } from '../../../lib/identity';
import { errorMessage } from '../../../lib/messages';
import { listProfiles, type Profile } from '../../../lib/vpnApi';

export const dynamic = 'force-dynamic';

// Next hands us the name still URL-encoded ("a%20b").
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

  let profile: Profile | undefined;
  let error: string | null = null;
  try {
    profile = (await listProfiles()).find((p) => p.name === name);
  } catch (err) {
    error = errorMessage(err);
  }

  if (!profile) {
    return (
      <main className="page page-narrow">
        <PageHeader title="Revoke a profile" />
        <Notice tone="error">{error ?? `No profile named ${name}`}</Notice>
        <div>
          <LinkButton href="/" variant="secondary">
            Back to profiles
          </LinkButton>
        </div>
      </main>
    );
  }

  return (
    <main className="page page-narrow">
      <PageHeader title={`Revoke ${profile.name}?`} />
      <ProfileSummary profile={profile} />
      <p>Devices using it lose access right away.</p>
      <RevokeForm name={profile.name} />
    </main>
  );
}
