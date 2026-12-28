import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const styles = readFileSync(join(root, 'site/styles.css'), 'utf8');
const scrollbar = readFileSync(join(root, 'site/scrollbar.css'), 'utf8');
const header = readFileSync(join(root, 'site/site-header.css'), 'utf8');
const polish = readFileSync(join(root, 'site/site-polish.css'), 'utf8');

const scrollbarRule = scrollbar.slice(
  scrollbar.indexOf('Two sizes of one pill scrollbar')
);
const regularRule = scrollbarRule.slice(0, scrollbarRule.indexOf('Thin tier.'));
const thinRule = scrollbarRule.slice(scrollbarRule.indexOf('Thin tier.'));
const thinSelectors = thinRule
  .slice(thinRule.indexOf(':where('), thinRule.indexOf(') {'))
  .replace(/\s+/g, ' ');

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

  '.panel-body',
  '.landing-snippet',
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

const thinTargets = [
  '[data-editor-frame] [data-editor-scroll]',
  '[data-editor-scroll]',
  '[data-lexical-editor] > div:has(> table)',
  '.heroui-code-block',
  '[data-editor-slash-menu]',
  '[data-editor-suggestion-menu]',
  '.docs-example-code',
  '.docs-code-card pre',
  '.docs-block-reference',
  '.docs-table-scroll',
  '.landing-snippet',
];

const pageOnly = [
  'html',
  'textarea',
  '.docs-sidebar-viewport',
  '.docs-toc',
  '.docs-search-results',
  '.playground-panel',
  '.playground-code',
  '.playground-table-wrap',
  '.panel-body',
  '[data-admin-nav="tabs"]',
  '.modal__body--scroll-inside',
  '.drawer__body',
];

const backdrops = [
  '.modal__backdrop',
  '.alert-dialog__backdrop',
  '.drawer__backdrop',
  '.docs-drawer-backdrop',
  '.docs-search-backdrop',
];

test('shared scrollbars load independently of the HeroUI design-system slot', () => {
  const imports = styles.slice(0, styles.indexOf('@source'));
  expect(imports).toContain('@import "./scrollbar.css";');
  expect(imports).not.toContain('@import "./design-system.css";');
  expect(readFileSync(join(root, 'site/ui/hero.css'), 'utf8')).toContain('@import "../design-system.css";');
  expect(styles).not.toContain('Two sizes of one pill scrollbar');
  expect(styles).not.toContain('--scrollbar-size:');
});

test('both scrollbar tiers share one token-driven paint', () => {
  expect(regularRule).toContain('--scrollbar-size: 16px');
  expect(regularRule).toContain('--scrollbar-inset: 3px');
  expect(regularRule).toContain('--scrollbar-width: auto');
  expect(regularRule).toContain('scrollbar-width: var(--scrollbar-width)');
  expect(regularRule).toContain('width: var(--scrollbar-size)');
  expect(regularRule).toContain('height: var(--scrollbar-size)');
  expect(regularRule).toContain(
    'border: var(--scrollbar-inset) solid transparent'
  );
  expect(regularRule).toContain('border-radius: calc(var(--radius) * 4)');
  expect(regularRule).toContain('background-clip: padding-box');
  expect(regularRule).toContain(
    'color-mix(in oklab, var(--foreground) 52%, transparent)'
  );
  expect(regularRule).toContain(
    'color-mix(in oklab, var(--foreground) 70%, transparent)'
  );
  expect(regularRule).toContain(
    'color-mix(in oklab, var(--foreground) 86%, transparent)'
  );
  expect(regularRule).toContain(
    'color-mix(in oklab, var(--foreground) 6%, transparent)'
  );
  expect(regularRule).toContain('&:focus-within');
  expect(regularRule).toContain('&::-webkit-scrollbar-thumb:active');
  expect(regularRule).toContain('scrollbar-width: auto');
  expect(regularRule).not.toContain('--scrollbar-size: 12px');
  expect(regularRule).not.toContain('scrollbar-width: thin');
  expect(regularRule).not.toContain('background-color: var(--scrollbar)');
  expect(regularRule).not.toContain('width: 16px');
  expect(regularRule).not.toContain('width: 12px');
  expect(regularRule).not.toContain('*::-webkit-scrollbar');
  expect(thinRule).not.toContain('color-mix');
  expect(scrollbarRule).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  expect(scrollbarRule).not.toMatch(/\b(?:rgb|hsl|oklch|lab|lch)\(/);
});

test('the thin tier shrinks geometry without a second color scale', () => {
  expect(thinRule).toContain('--scrollbar-size: 12px');
  expect(thinRule).toContain('--scrollbar-inset: 3px');
  expect(thinRule).toContain('--scrollbar-width: thin');
  expect(thinRule).not.toContain('--scrollbar-size: 16px');
  expect(thinRule).not.toContain('width: 12px');
  expect(thinRule).toContain(
    '--scroll-shadow-scrollbar-size: var(--scrollbar-size, 16px)'
  );
  for (const target of thinTargets) expect(thinSelectors).toContain(target);
  expect(thinSelectors).toContain(
    '[data-editor-frame] .scroll-shadow--horizontal:not(.scroll-shadow--hide-scrollbar)'
  );
  expect(thinSelectors).toContain(
    '[data-lexical-editor] .scroll-shadow--horizontal:not(.scroll-shadow--hide-scrollbar)'
  );
  for (const target of pageOnly) {
    expect(thinSelectors).not.toContain(target);
  }
});

test('the shared rule covers scroll containers and not overlay backdrops', () => {
  for (const target of covered) expect(regularRule).toContain(target);
  for (const backdrop of backdrops) {
    expect(regularRule).toContain(backdrop);
    expect(scrollbarRule).not.toContain(`${backdrop}::-webkit-scrollbar`);
  }
  expect(regularRule).toContain('.site-nav is also excluded');
  expect(scrollbarRule).not.toMatch(/^\s*\.site-nav\b/m);
  expect(scrollbarRule).not.toMatch(/^\s*\[data-lexical-editor\],$/m);
});

test('header nav keeps its hidden bar and polish does not add a second one', () => {
  expect(header).toContain('scrollbar-width: none');
  expect(header).toContain('.site-nav::-webkit-scrollbar');
  expect(polish).not.toContain('::-webkit-scrollbar');
});
