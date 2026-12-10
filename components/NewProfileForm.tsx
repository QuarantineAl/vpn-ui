'use client';
// The New profile form. After saving, it swaps itself for the profile (shown once).
import { useActionState, useId, useRef, useState, type FormEvent } from 'react';
import { Button } from '@quarantineal/ui';
import { createProfile, type CreateState } from '../app/new/actions';
import { NAME_PATTERN } from '../lib/names';
import { ProfileShownOnce } from './ProfileShownOnce';
import { LinkButton, Notice } from './ui';

const NAME_HINT = 'a-z, 0-9 and -, up to 32 characters';

export function NewProfileForm() {
  const [state, action, pending] = useActionState<CreateState, FormData>(createProfile, { status: 'idle' });
  const [nameError, setNameError] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const id = useId();

  if (state.status === 'done') {
    return <ProfileShownOnce name={state.name} config={state.config} qrSvg={state.qrSvg} />;
  }

  // Check the name here first; the engine still has the final say.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    if (pending) {
      e.preventDefault(); // one profile per click
      return;
    }
    if (!NAME_PATTERN.test(nameRef.current?.value ?? '')) {
      e.preventDefault();
      setNameError(true);
      nameRef.current?.focus();
    }
  }

  const typedName = state.status === 'error' ? state.name : '';
  const kind = state.status === 'error' ? state.kind : 'internet-only';

  return (
    <form action={action} onSubmit={onSubmit} noValidate className="form" aria-busy={pending}>
      {state.status === 'error' && <Notice tone="error">{state.message}</Notice>}

      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input
          ref={nameRef}
          id={`${id}-name`}
          name="name"
          type="text"
          defaultValue={typedName}
          required
          maxLength={32}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          enterKeyHint="go"
          aria-invalid={nameError}
          aria-describedby={`${id}-hint`}
          onChange={() => nameError && setNameError(false)}
        />
        <p id={`${id}-hint`} className={nameError ? 'hint hint-error' : 'hint'}>
          {nameError && <span>Not allowed. Use </span>}
          <span>{NAME_HINT}</span>
        </p>
      </div>

      <fieldset className="field">
        <legend>Kind</legend>
        <label className="choice">
          <input type="radio" name="kind" value="internet-only" defaultChecked={kind === 'internet-only'} />
          <span>
            <span className="choice-title">Internet only</span>
            <span className="muted">The internet and your organization&apos;s websites. Nothing else on the server.</span>
          </span>
        </label>
        <label className="choice">
          <input type="radio" name="kind" value="full" defaultChecked={kind === 'full'} />
          <span>
            <span className="choice-title">Full</span>
            <span className="muted">Also the server&apos;s internal services, like the database, and the network the server is on.</span>
          </span>
        </label>
      </fieldset>

      <div className="form-actions">
        <Button render="button" type="submit" disabled={pending} className="press">
          {pending ? 'Making profile…' : 'Make profile'}
        </Button>
        <LinkButton href="/" variant="secondary">
          Cancel
        </LinkButton>
      </div>
    </form>
  );
}
