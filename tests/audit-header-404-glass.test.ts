import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const headerCss = readFileSync(
  new URL('../site/site-header-scrolled.css', import.meta.url),
  'utf8'
);
const demoCss = readFileSync(
  new URL('../site/pages/landing-demo.css', import.meta.url),
  'utf8'
);

test('scrolled header keeps the capsule veil on an opaque page background', () => {
  const scrolled = headerCss.slice(
    headerCss.indexOf('.site-header-inner.is-scrolled {'),
    headerCss.indexOf('.site-header-inner.is-scrolled::before')
  );
  expect(scrolled).toContain('isolation: isolate');
  expect(scrolled).toContain('background: var(--background)');
  expect(scrolled).not.toContain('80%, transparent');
  expect(headerCss).toContain(
    'background: color-mix(in oklab, var(--surface-secondary) 80%, transparent)'
  );
  expect(headerCss).toContain('.site-header-inner.is-scrolled::before');
});

test('landing preset tabs outrank pro theme toggle fills', () => {
  const flat = demoCss.replace(/\s+/g, ' ');
  expect(flat).toContain(
    '.landing-demo-presets .landing-demo-preset:is([data-selected="true"], [aria-pressed="true"])'
  );
  expect(flat).toContain('backdrop-filter: none');
  expect(flat).toContain('min-width: max-content');
  expect(flat).toContain('background-color: transparent');
});
