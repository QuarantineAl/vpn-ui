// Small building blocks shared by the pages. Plain HTML styled in
// app/globals.css with the toolkit's color tokens (--ink, --accent, ...).
// No toolkit components here: its Button only takes text, and these need icons.
import Link from 'next/link';
import type { MouseEventHandler, ReactNode } from 'react';
import { AlertCircle, ChevronLeft, CircleCheck, Globe, Info, Server, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { Kind } from '../lib/vpnApi';

// A lucide icon at the app's stroke width. Decorative: the text next to it says the same.
export function Icon({ icon: Glyph, size = 16, className }: { icon: LucideIcon; size?: 16 | 20 | 12; className?: string }) {
  return <Glyph size={size} strokeWidth={1.75} aria-hidden="true" focusable="false" className={className} />;
}

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'quiet-danger';

export const buttonClass = (variant: ButtonVariant) => `btn btn-${variant} press`;

// A link that looks like a button. Navigation stays a real <a>.
export function LinkButton({
  href,
  children,
  variant = 'primary',
  icon,
  label,
  plain = false,
  prefetch,
  onClick,
}: {
  href: string;
  children: string;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  // Accessible name when the visible text alone is unclear ("Revoke" -> "Revoke alice").
  label?: string;
  // A full page load instead of Next's client-side navigation.
  plain?: boolean;
  // false: don't load the target ahead of time (it costs an engine call).
  prefetch?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const props = { href, onClick, 'aria-label': label, className: buttonClass(variant) };
  const content = (
    <>
      {icon && <Icon icon={icon} />}
      {children}
    </>
  );
  return plain ? <a {...props}>{content}</a> : <Link {...props} prefetch={prefetch}>{content}</Link>;
}

// "< Profiles" above a page title. A full page load on purpose: leaving the
// New profile page must fire `pagehide`, which wipes a profile shown there.
export function BackLink() {
  return (
    <a href="/" className="back-link">
      <Icon icon={ChevronLeft} />
      Profiles
    </a>
  );
}

const NOTICE_ICONS = { info: Info, success: CircleCheck, warning: TriangleAlert, error: AlertCircle };

// A boxed message. `error` is announced right away; the others politely.
export function Notice({
  tone = 'info',
  children,
  detail,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  children: string;
  // A second, quieter sentence under the message.
  detail?: string;
}) {
  return (
    <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon icon={NOTICE_ICONS[tone]} size={20} className="notice-icon" />
      <div className="notice-body">
        <p className="notice-title">
          <RichText text={children} />
        </p>
        {detail && <p>{detail}</p>}
      </div>
    </div>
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

// A profile's kind as a pill with an icon. Full access gets the accent tone.
export function KindPill({ kind }: { kind: Kind }) {
  return kind === 'full' ? (
    <span className="pill pill-full">
      <Icon icon={Server} size={12} />
      Full
    </span>
  ) : (
    <span className="pill pill-internet">
      <Icon icon={Globe} size={12} />
      Internet only
    </span>
  );
}

// A small static status dot. The words next to it carry the meaning.
export function Dot({ tone }: { tone: 'success' | 'danger' | 'off' }) {
  return <span className={`dot dot-${tone}`} aria-hidden="true" />;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}
