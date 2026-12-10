'use client';
// The Revoke / Cancel buttons. Shows the engine's message if revoking fails.
import { useActionState } from 'react';
import { Button } from '@quarantineal/ui';
import { revokeProfile } from '../app/revoke/[name]/actions';
import { LinkButton, Notice } from './ui';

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
        {/* Danger colors from the toolkit tokens, so it doesn't look like the usual primary action. */}
        <Button
          render="button"
          type="submit"
          disabled={pending}
          className="press"
          backgroundColor="$danger"
          borderColor="$danger"
          pressStyle={{ backgroundColor: '$danger', borderColor: '$danger' }}
        >
          {pending ? 'Revoking…' : 'Revoke'}
        </Button>
        <LinkButton href="/" variant="secondary">
          Cancel
        </LinkButton>
      </div>
    </form>
  );
}
