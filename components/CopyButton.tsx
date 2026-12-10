'use client';
// "Copy text": copies to the clipboard, then says "Copied" for 2 seconds.
// The message also goes to a live region, so screen readers hear it.
import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { buttonClass, Icon } from './ui';

type State = 'idle' | 'copied' | 'failed';
const LABELS: Record<State, string> = { idle: 'Copy text', copied: 'Copied', failed: 'Copy failed' };

export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<State>('idle');
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const last = useRef('');

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    let next: State = 'copied';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = 'failed'; // no clipboard (plain http) or permission denied
    }
    // VoiceOver skips a message that repeats the last one; a no-break space makes it differ.
    const said = LABELS[next] === last.current ? `${LABELS[next]} ` : LABELS[next];
    last.current = said;
    setState(next);
    setMessage(said);
    timer.current = setTimeout(() => {
      setState('idle');
      setMessage('');
    }, 2000);
  }

  return (
    <>
      <button type="button" className={`${buttonClass('secondary')} copy-button`} data-state={state} onClick={copy}>
        <span className="swap">
          <Icon icon={Copy} className="swap-idle" />
          <Icon icon={Check} className="swap-done" />
        </span>
        {LABELS[state]}
      </button>
      <span role="status" className="visually-hidden">
        {message}
      </span>
    </>
  );
}
