'use client';
// A new profile, shown once: download, QR code, setup steps and text. Nothing
// here is saved, and we make sure it can't come back: Back to profiles
// replaces this history entry, and the profile is wiped when the page is left
// or restored from the browser's back/forward cache.
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Check, Download } from 'lucide-react';
import { leaveTo } from '../lib/leave';
import { CopyButton } from './CopyButton';
import { buttonClass, Icon, LinkButton, Notice } from './ui';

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
      <section className="card shown-once">
        <p>This profile is no longer shown. If you didn&apos;t save it, revoke it and make a new one.</p>
        <div>
          <LinkButton href="/" variant="secondary" plain>
            Back to profiles
          </LinkButton>
        </div>
      </section>
    );
  }

  return (
    <section className="shown-once reveal" aria-labelledby="shown-once-title">
      <div className="ready">
        <span className="ready-icon">
          <Icon icon={Check} size={20} />
        </span>
        <h2 className="ready-title" id="shown-once-title" tabIndex={-1} ref={headingRef}>
          {`${name} is ready`}
        </h2>
      </div>
      <Notice
        tone="warning"
        detail="Download it or scan the QR code now. If you lose it, revoke it and make a new one."
      >
        This is the only time this profile is shown.
      </Notice>

      {/* On phones: download first, then the QR, then the steps. From 640 px: QR left, steps and buttons right. */}
      <div className="setup">
        {href && (
          <div className="setup-actions">
            <a href={href} download={`${name}.conf`} className={buttonClass('primary')}>
              <Icon icon={Download} />
              {`Download ${name}.conf`}
            </a>
            <CopyButton text={config} />
          </div>
        )}

        {qrSvg && (
          <figure className="card qr-card">
            {/* The SVG comes from the qrcode package on our server, not from user text. */}
            <div className="qr" role="img" aria-label={`QR code for ${name}`} dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <figcaption className="meta">Scan with the WireGuard app</figcaption>
          </figure>
        )}

        <div className="setup-steps">
          <h3 className="section-title">Set it up</h3>
          <ol className="steps">
            {/* Each step's text sits in one span: the li is a grid (number, text). */}
            <li>
              <span>
                {/* A new tab: leaving this page wipes the profile. */}
                Install{' '}
                <a href="https://www.wireguard.com/install/" target="_blank" rel="noopener noreferrer">
                  WireGuard
                </a>{' '}
                on the device.
              </span>
            </li>
            <li>
              <span>Scan the QR code on your phone, or download the file on a computer and import it.</span>
            </li>
            <li>
              <span>Turn the tunnel on.</span>
            </li>
          </ol>
        </div>
      </div>

      {/* Closed by default, so the private key isn't on screen unless someone asks. */}
      <details className="profile-text">
        <summary>Show profile text</summary>
        <pre>{config}</pre>
      </details>

      {/* A real href for when JavaScript is off; with it, we replace history instead. */}
      <div>
        <LinkButton href="/" variant="secondary" plain onClick={backToList}>
          Back to profiles
        </LinkButton>
      </div>
    </section>
  );
}
