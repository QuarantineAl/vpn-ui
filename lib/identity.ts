// Who is signed in. The oauth2-proxy in front of us sets x-forwarded-email;
// only that proxy can reach this app, so we trust the header (after a check).
import { headers } from 'next/headers';

const MAX_EMAIL_LENGTH = 254;

// The email, or null if the header is missing or looks wrong.
export function currentEmail(h: Headers): string | null {
  const value = h.get('x-forwarded-email');
  if (!value) return null;
  if (value.length > MAX_EMAIL_LENGTH) return null;
  if (!value.includes('@')) return null;
  // No newlines or other control characters.
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  return value;
}

// For server components and actions. Throws when nobody is signed in.
export async function requireEmail(): Promise<string> {
  const email = currentEmail(await headers());
  if (!email) throw new Error('Not signed in');
  return email;
}
