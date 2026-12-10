'use client';
// A new profile, shown once: download, QR code and text. Nothing here is
// saved, and we make sure it can't come back: Back to profiles replaces this
// history entry, and the profile is wiped when the page is left or restored
// from the browser's back/forward cache.
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Button, Text } from '@quarantineal/ui';
import { leaveTo } from '../lib/leave';
import { LinkButton, Notice } from './ui';

export function ProfileShownOnce({ name, config, qrSvg }: { name: string; config: string; qrSvg: string }) {
  const [href, setHref] = useState<string>();
  const [wiped, setWiped] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The download is a file made in the browser, so the text never goes back to the server.
  // Made before paint, and only with JavaScript: without it there is no link at all.
  useLayoutEffect(() => {
    const url = URL.createObjectURL(new Blob([config], { type: 'application/octet-stream' }));
    setHref(url);
    return () => URL.revokeObjectURL(url);
  }, [config]);

  // Move focus here so screen readers announce the result.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // Wipe the profile when leaving (before the browser saves a snapshot), and
  // again if a snapshot is restored anyway.
  useEffect(() => {
    const wipe = () => flushSync(() => setWiped(true));
    const onShow = (e: PageTransitionEvent) => e.persisted && wipe();
    window.addEventListener('pagehide', wipe);
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('pagehide', wipe);
      window.removeEventListener('pageshow', onShow);
    };
  }, []);

  const backToList = (e: MouseEvent) => {
    e.preventDefault();
    leaveTo('/');
  };

  if (wiped) {
    return (
      <section className="shown-once">
        <p>This profile is no longer shown. If you didn&apos;t save it, revoke it and make a new one.</p>
        <LinkButton href="/" variant="secondary" plain>
          Back to profiles
        </LinkButton>
      </section>
    );
  }

  return (
    <section className="shown-once reveal" aria-labelledby="shown-once-title">
      <Text variant="headingMd" render="h2" id="shown-once-title" tabIndex={-1} ref={headingRef}>
        {`Profile ${name} is ready`}
      </Text>
      <Notice tone="warning">This is the only time this profile is shown.</Notice>
      <p className="muted">Download it or scan the QR code now. If you lose it, revoke it and make a new one.</p>

      {href && (
        <div className="shown-once-actions">
          <Button render={<a href={href} download={`${name}.conf`} />} role="link" className="press">
            {`Download ${name}.conf`}
          </Button>
        </div>
      )}

      {qrSvg && (
        <figure className="qr-figure">
          {/* The SVG comes from the qrcode package on our server, not from user text. */}
          <div className="qr" role="img" aria-label={`QR code for ${name}`} dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <figcaption className="muted">Scan it with the WireGuard app on another device.</figcaption>
        </figure>
      )}

      <div className="config">
        <Text variant="bodySm" render="h3" margin={0}>
          Profile text
        </Text>
        <pre>{config}</pre>
      </div>

      {/* A real href for when JavaScript is off; with it, we replace history instead. */}
      <LinkButton href="/" variant="secondary" plain onClick={backToList}>
        Back to profiles
      </LinkButton>
    </section>
  );
}
