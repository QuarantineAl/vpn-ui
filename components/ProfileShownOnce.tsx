'use client';
// A new profile, shown once: download, QR code and text. Nothing here is
// saved; leaving or reloading the page drops it for good.
import { useEffect, useRef, useState } from 'react';
import { Button, Text } from '@quarantineal/ui';
import { LinkButton, Notice } from './ui';

export function ProfileShownOnce({ name, config, qrSvg }: { name: string; config: string; qrSvg: string }) {
  const [href, setHref] = useState<string>();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The download is a file made in the browser, so the text never goes back to the server.
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([config], { type: 'application/octet-stream' }));
    setHref(url);
    return () => URL.revokeObjectURL(url);
  }, [config]);

  // Move focus here so screen readers announce the result.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="shown-once reveal" aria-labelledby="shown-once-title">
      <Text variant="headingMd" render="h2" id="shown-once-title" tabIndex={-1} ref={headingRef}>
        {`Profile ${name} is ready`}
      </Text>
      <Notice tone="warning">This is the only time this profile is shown.</Notice>
      <p className="muted">Download it or scan the QR code now. If you lose it, revoke it and make a new one.</p>

      <div className="shown-once-actions">
        <Button render={<a href={href} download={`${name}.conf`} />} role="link" className="press">
          {`Download ${name}.conf`}
        </Button>
      </div>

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

      <LinkButton href="/" variant="secondary" plain>
        Back to profiles
      </LinkButton>
    </section>
  );
}
