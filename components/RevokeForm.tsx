'use client';
// The Revoke / Cancel buttons. Shows the engine's message if revoking fails.
import { useActionState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { revokeProfile } from '../app/revoke/[name]/actions';
import { buttonClass, Icon, LinkButton, Notice } from './ui';

type State = { message: string } | null;

export function RevokeForm({ name }: { name: string }) {
  // Bound to the name, so it also works before the page's JavaScript loads.
  const [state, action, pending] = useActionState<State, FormData>(revokeProfile.bind(null, name), null);

  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault() /* one revoke per click */}
      className="form"
      aria-busy={pending}
    >
      {state?.message && <Notice tone="error">{state.message}</Notice>}
      <div className="form-actions">
        <button type="submit" disabled={pending} className={buttonClass('danger')}>
          <Icon icon={pending ? Loader2 : Trash2} className={pending ? 'spin' : undefined} />
          {pending ? 'Revoking…' : 'Revoke'}
        </button>
        <LinkButton href="/" variant="secondary">
          Cancel
        </LinkButton>
      </div>
    </form>
  );
}
