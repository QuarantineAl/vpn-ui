import { expect, test } from 'vitest';
import { GET } from '../app/healthz/route';

test('healthz answers 200 ok', async () => {
  const res = await GET();
  expect(res.status).toBe(200);
  expect(await res.text()).toBe('ok');
});
