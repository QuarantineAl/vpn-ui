import { expect, test } from 'vitest';
import { errorMessage, sentenceCase, UNAVAILABLE_MESSAGE } from '../lib/messages';
import { VpnApiError } from '../lib/vpnApi';

test('sentenceCase capitalizes the first letter only', () => {
  expect(sentenceCase('a profile named taken already exists')).toBe('A profile named taken already exists');
  expect(sentenceCase('Already fine')).toBe('Already fine');
  expect(sentenceCase('')).toBe('');
});

test('errorMessage shows engine errors in sentence case', () => {
  expect(errorMessage(new VpnApiError('exists', 'a profile named taken already exists'))).toBe(
    'A profile named taken already exists',
  );
  expect(errorMessage(new VpnApiError('unavailable', 'x'))).toBe(UNAVAILABLE_MESSAGE);
  expect(errorMessage(new Error('boom'))).toBe('Something went wrong.');
});
