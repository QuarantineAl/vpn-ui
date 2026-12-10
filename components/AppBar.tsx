// The bar at the top of every page: what this is, which server, who is signed in.
import { ShieldCheck } from 'lucide-react';
import { Icon } from './ui';

export function AppBar({ email, host }: { email: string | null; host: string }) {
  return (
    <header className="appbar">
      <div className="appbar-inner">
        {/* A full page load, so leaving a just-made profile wipes it (see ProfileShownOnce). */}
        <a href="/" className="brand">
          <Icon icon={ShieldCheck} size={20} className="brand-icon" />
          <span className="brand-name">VPN</span>
        </a>
        {host && <span className="brand-host">{host}</span>}
        <div className="appbar-end">
          {email && (
            <span className="appbar-email" title={email}>
              {email}
            </span>
          )}
          <a href="/oauth2/sign_out" className="signout">
            Sign out
          </a>
        </div>
      </div>
    </header>
  );
}
