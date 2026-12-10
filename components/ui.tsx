'use client';
// Small building blocks shared by the pages. They wrap the toolkit
// (@quarantineal/ui), which only works in client components.
import Link from 'next/link';
import type { MouseEventHandler, ReactNode } from 'react';
import { Badge, Button, Card, Text } from '@quarantineal/ui';
import type { Kind } from '../lib/vpnApi';

// A link that looks like a toolkit button. Navigation stays a real <a>.
export function LinkButton({
  href,
  children,
  variant = 'primary',
  label,
  plain = false,
  onClick,
}: {
  href: string;
  children: string;
  variant?: 'primary' | 'secondary';
  // Accessible name when the visible text alone is unclear ("Revoke" -> "Revoke alice").
  label?: string;
  // A full page load instead of Next's client-side navigation.
  plain?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const anchor = plain ? <a href={href} onClick={onClick} /> : <Link href={href} onClick={onClick} />;
  return (
    <Button variant={variant} render={anchor} role="link" aria-label={label} className="press">
      {children}
    </Button>
  );
}

export function PageHeader({ title, action, children }: { title: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-header">
      <div className="page-title">
        <Text variant="headingLg" render="h1">
          {title}
        </Text>
        {children}
      </div>
      {action}
    </header>
  );
}

// A boxed message. `error` is announced right away; the others politely.
export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  children: string;
}) {
  const border = { info: '$hairline', success: '$success', warning: '$warning', error: '$danger' }[tone];
  return (
    <Card borderColor={border as '$hairline'} padding="$4" role={tone === 'error' ? 'alert' : 'status'}>
      <Text render="p" margin={0}>
        <RichText text={children} />
      </Text>
    </Card>
  );
}

// Shows `like this` parts of a message as code.
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part))}
    </>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return (
    <Text variant="bodySm" render="p" margin={0}>
      {children}
    </Text>
  );
}

// A profile's kind as a small label that hugs its text. Full access gets the
// toolkit's accent tone; internet-only gets a neutral gray one.
export function KindBadge({ kind }: { kind: Kind }) {
  return (
    <span className="kind">
      {kind === 'full' ? <Badge>{kind}</Badge> : <span className="kind-neutral">{kind}</span>}
    </span>
  );
}
