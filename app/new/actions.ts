'use server';
// Makes a profile. The profile text (it holds a private key) only lives in
// this function's return value and the browser's memory: never logged or stored.
import QRCode from 'qrcode';
import { requireEmail } from '../../lib/identity';
import { errorMessage } from '../../lib/messages';
import { addProfile, VpnApiError, type Kind } from '../../lib/vpnApi';

export type CreateState =
  | { status: 'idle' }
  | { status: 'error'; message: string; name: string; kind: Kind }
  | { status: 'done'; name: string; config: string; qrSvg: string };

export async function createProfile(_prev: CreateState, form: FormData): Promise<CreateState> {
  const email = await requireEmail();
  const rawName = form.get('name');
  const name = typeof rawName === 'string' ? rawName : '';
  const kind = form.get('kind');

  if (kind !== 'full' && kind !== 'internet-only') {
    return { status: 'error', message: 'Pick a kind: internet only or full.', name, kind: 'internet-only' };
  }

  let config: string;
  try {
    ({ config } = await addProfile(name, kind, email));
  } catch (err) {
    if (err instanceof VpnApiError) return { status: 'error', message: errorMessage(err), name, kind };
    throw err;
  }

  // The profile exists now, so a QR failure must not hide the text.
  let qrSvg = '';
  try {
    qrSvg = await QRCode.toString(config, { type: 'svg' });
  } catch {
    qrSvg = '';
  }
  return { status: 'done', name, config, qrSvg };
}
