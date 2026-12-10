'use client';
// The New profile form. After saving, it swaps itself for the profile (shown once).
import { useActionState, useId, useRef, useState, type FormEvent } from 'react';
import { Check, Globe, Loader2, Server, type LucideIcon } from 'lucide-react';
import { createProfile, type CreateState } from '../app/new/actions';
import { NAME_PATTERN } from '../lib/names';
import type { Kind } from '../lib/vpnApi';
import { ProfileShownOnce } from './ProfileShownOnce';
import { buttonClass, Icon, LinkButton, Notice } from './ui';

const NAME_HINT = 'a-z, 0-9 and -, up to 32 characters';

const KINDS: { value: Kind; title: string; text: string; icon: LucideIcon }[] = [
  {
    value: 'internet-only',
    title: 'Internet only',
    text: "The internet and your organization's websites. Nothing else on the server.",
    icon: Globe,
  },
  {
    value: 'full',
    title: 'Full',
    text: "Also the server's internal services, like the database, and the network the server is on.",
    icon: Server,
  },
];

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
    <form action={action} onSubmit={onSubmit} noValidate className="card form" aria-busy={pending}>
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
        <div className="choices">
          {KINDS.map((k) => (
            // The radio is real (keyboard, forms, screen readers); it is just drawn as the whole card.
            <label key={k.value} className="choice">
              <input type="radio" name="kind" value={k.value} defaultChecked={kind === k.value} className="choice-input" />
              <span className="choice-icon">
                <Icon icon={k.icon} size={20} />
              </span>
              <span className="choice-text">
                <span className="choice-title">{k.title}</span>
                <span className="choice-desc">{k.text}</span>
              </span>
              <span className="choice-check">
                <Icon icon={Check} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form-actions">
        <button type="submit" disabled={pending} className={buttonClass('primary')}>
          {pending && <Icon icon={Loader2} className="spin" />}
          {pending ? 'Making profile…' : 'Make profile'}
        </button>
        <LinkButton href="/" variant="secondary">
          Cancel
        </LinkButton>
      </div>
    </form>
  );
}
