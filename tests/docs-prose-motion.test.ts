import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const prose = readFileSync(
  new URL('../site/docs-prose.css', import.meta.url),
  'utf8'
);

test('docs prose links animate underline color and offset with reduced-motion opt out', () => {
  expect(prose).toContain('text-decoration-color 200ms ease');
  expect(prose).toContain('text-underline-offset 200ms ease');
  expect(prose).toContain('a:not(.not-prose *):is(:hover, :focus-visible)');
  expect(prose).toMatch(
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.docs-prose a:not\(\.not-prose \*\)[\s\S]*?transition: none;/
  );
});
