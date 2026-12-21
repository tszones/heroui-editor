import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const styles = readFileSync(join(root, 'site/styles.css'), 'utf8');
const header = readFileSync(join(root, 'site/site-header.css'), 'utf8');
const polish = readFileSync(join(root, 'site/site-polish.css'), 'utf8');

const scrollbarRule = styles.slice(
  styles.indexOf('One pill scrollbar'),
  styles.indexOf('Shiki runs at build time')
);

const covered = [
  'html',
  'textarea',
  '.overflow-auto',
  '.overflow-x-auto',
  '.overflow-y-auto',
  '.docs-sidebar-viewport',
  '.docs-toc',
  '.docs-toc-popover',
  '.docs-search-results',
  '.docs-example-code',
  '.docs-code-card pre',
  '.docs-block-reference',
  '.docs-table-scroll',
  '.theme-popover',
  '.playground-panel',
  '.playground-code',
  '.playground-table-wrap',
  '.themes-scene-switch',
  '.themes-drawer-body',
  '.heroui-code-block',
  '[data-editor-scroll]',
  '[data-admin-nav="tabs"]',
  '[data-slot="list-box"]',
  '[data-slot="dropdown-menu"]',
  '.drawer__body',
  '.modal__body--scroll-inside',
  '.alert-dialog__body',
  '.table__scroll-container',
];

const backdrops = [
  '.modal__backdrop',
  '.alert-dialog__backdrop',
  '.drawer__backdrop',
  '.docs-drawer-backdrop',
  '.docs-search-backdrop',
];

test('pill scrollbars share one token-driven geometry', () => {
  expect(scrollbarRule).toContain('width: 16px');
  expect(scrollbarRule).toContain('height: 16px');
  expect(scrollbarRule).toContain('border: 3px solid transparent');
  expect(scrollbarRule).toContain('border-radius: calc(var(--radius) * 4)');
  expect(scrollbarRule).toContain('background-clip: padding-box');
  expect(scrollbarRule).toContain(
    'color-mix(in oklab, var(--foreground) 52%, transparent)'
  );
  expect(scrollbarRule).toContain(
    'color-mix(in oklab, var(--foreground) 70%, transparent)'
  );
  expect(scrollbarRule).toContain(
    'color-mix(in oklab, var(--foreground) 86%, transparent)'
  );
  expect(scrollbarRule).toContain(
    'color-mix(in oklab, var(--foreground) 6%, transparent)'
  );
  expect(scrollbarRule).toContain('&:focus-within');
  expect(scrollbarRule).toContain('&::-webkit-scrollbar-thumb:active');
  expect(scrollbarRule).toContain('scrollbar-width: auto');
  expect(scrollbarRule).not.toContain('scrollbar-width: thin');
  expect(scrollbarRule).not.toContain('background-color: var(--scrollbar)');
  expect(scrollbarRule).not.toContain('width: 12px');
  expect(scrollbarRule).toContain('--scroll-shadow-scrollbar-size: 16px');
  expect(scrollbarRule).not.toContain('*::-webkit-scrollbar');
  expect(scrollbarRule).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  expect(scrollbarRule).not.toMatch(/\b(?:rgb|hsl|oklch|lab|lch)\(/);
});

test('the shared rule covers scroll containers and not overlay backdrops', () => {
  for (const target of covered) expect(scrollbarRule).toContain(target);
  for (const backdrop of backdrops) {
    expect(scrollbarRule).toContain(backdrop);
    expect(scrollbarRule).not.toContain(`${backdrop}::-webkit-scrollbar`);
  }
  expect(scrollbarRule).toContain('.site-nav is also excluded');
  expect(scrollbarRule).not.toMatch(/^\s*\.site-nav\b/m);
});

test('header nav keeps its hidden bar and polish does not add a second one', () => {
  expect(header).toContain('scrollbar-width: none');
  expect(header).toContain('.site-nav::-webkit-scrollbar');
  expect(polish).not.toContain('::-webkit-scrollbar');
});
