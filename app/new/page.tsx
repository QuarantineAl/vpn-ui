// The New profile page.
import { NewProfileForm } from '../../components/NewProfileForm';
import { PageHeader } from '../../components/ui';
import { requireEmail } from '../../lib/identity';

// Rendered per request, never cached (see also next.config.ts headers).
export const dynamic = 'force-dynamic';

export default async function NewProfilePage() {
  await requireEmail();
  return (
    <main className="page page-narrow">
      <PageHeader title="New profile" />
      <NewProfileForm />
    </main>
  );
}
