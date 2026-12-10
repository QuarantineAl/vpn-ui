// Turns an engine error into the sentence we show people. Server only.
import { VpnApiError } from './vpnApi';

export const UNAVAILABLE_MESSAGE =
  "The VPN service isn't answering. Check that the VPN is installed and up on the server (`quarantine vpn up`).";

// "a profile named x already exists" -> "A profile named x already exists".
export function sentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function errorMessage(err: unknown): string {
  if (err instanceof VpnApiError) {
    return err.code === 'unavailable' ? UNAVAILABLE_MESSAGE : sentenceCase(err.message);
  }
  return 'Something went wrong.';
}
