// The engine's status, asked at most once per request: the app bar (in the
// layout) and the Profiles page both need it.
import { cache } from 'react';
import { getStatus } from './vpnApi';

export const getStatusOnce = cache(() => getStatus());
