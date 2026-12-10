import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { dark, light } from '@quarantineal/design-tokens';

// app/globals.css copies the toolkit's color tokens; these tests catch drift
// when the toolkit changes a color.
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const lightBlock = css.slice(0, darkStart);
const darkBlock = css.slice(darkStart, css.indexOf('\n}\n', darkStart));

test('the light colors are the toolkit light tokens', () => {
  for (const [name, value] of Object.entries(light)) {
    expect(lightBlock).toContain(`--${name}: ${value};`);
  }
});

test('the dark colors are the toolkit dark tokens, under prefers-color-scheme', () => {
  expect(darkStart).toBeGreaterThan(0);
  for (const [name, value] of Object.entries(dark)) {
    expect(darkBlock).toContain(`--${name}: ${value};`);
  }
});

test('the browser is told both schemes are supported', () => {
  expect(lightBlock).toContain('color-scheme: light dark;');
});
