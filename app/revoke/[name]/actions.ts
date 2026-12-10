'use server';
// Revokes a profile, then goes back to the list.
import { redirect } from 'next/navigation';
import { requireEmail } from '../../../lib/identity';
import { errorMessage } from '../../../lib/messages';
import { NAME_PATTERN } from '../../../lib/names';
import { removeProfile, VpnApiError } from '../../../lib/vpnApi';

export async function revokeProfile(name: string): Promise<{ message: string }> {
  const email = await requireEmail();
  // Anyone can call an action with any value, so check it here too.
  if (typeof name !== 'string' || !NAME_PATTERN.test(name)) {
    return { message: "That isn't a profile name." };
  }
  try {
    await removeProfile(name, email);
  } catch (err) {
    if (err instanceof VpnApiError) return { message: errorMessage(err) };
    throw err;
  }
  // Outside the try: redirect() works by throwing.
  redirect(`/?removed=${encodeURIComponent(name)}`);
}
