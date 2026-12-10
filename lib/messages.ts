// Turns an engine error into the sentence we show people.
import { VpnApiError } from './vpnApi';

export const UNAVAILABLE_MESSAGE =
  "The VPN service isn't answering. Check that the VPN is installed and up on the server (`quarantine vpn up`).";

export function errorMessage(err: unknown): string {
  if (err instanceof VpnApiError) {
    return err.code === 'unavailable' ? UNAVAILABLE_MESSAGE : err.message;
  }
  return 'Something went wrong.';
}

// Profile names, as the engine allows them.
export const NAME_PATTERN = /^[a-z0-9-]{1,32}$/;
