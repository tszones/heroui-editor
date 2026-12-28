import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  normalizePresetName,
  parseThemeQuery,
  themeDataTheme,
  themeVariantClass,
} from '../site/lib/theme.ts';

const root = join(import.meta.dir, '..');

test('stylesheets follow the official HeroUI import order and keep an export slot', () => {
  const css = readFileSync(join(root, 'site/styles.css'), 'utf8');
  const imports = Array.from(
    css.matchAll(/^@import\s+"([^"]+)"(.*)$/gm),
    (match) => ({ spec: match[1], rest: match[2] })
  );
  const order = imports.map((entry) => entry.spec);
  const tailwind = order.indexOf('tailwindcss');
  expect(tailwind).toBeGreaterThanOrEqual(0);
  // Only compile-time token mappings and utility definitions are shared.
  for (const spec of [
    '@heroui/styles/themes/shared/theme.css',
    '@heroui/styles/utilities',
    '@heroui/styles/variants',
  ]) {
    expect(order.indexOf(spec)).toBeGreaterThan(tailwind);
  }
  // Component stylesheets load with the chunks that render the component.
  expect(order).not.toContain('@heroui/styles');
  expect(order).not.toContain('@heroui/styles/components/index.css');
  // No Pro component is on the site, so its styles would only slow pages down.
  expect(order).not.toContain('@heroui-pro/react/css');
  const hero = readFileSync(join(root, 'site/ui/hero.css'), 'utf8');
  const isolated = [
    '@heroui/styles/base/base.css',
    '@heroui/styles/base/scrollbar.css',
    '@heroui/styles/themes/default/variables.css',
    '../design-system.css',
  ];
  const importsForHero = [...hero.matchAll(/^@import\s+"([^"]+)"/gm)].map(match => match[1]);
  expect(importsForHero).toEqual(isolated);
  for (const spec of isolated) expect(order).not.toContain(spec);
  expect(order).not.toContain('@heroui/styles/themes/default/index.css');
  expect(order).not.toContain('./design-system.css');
});

test('site loads official Pro themes on demand and keeps the Pro package dev-only', () => {
  const loader = readFileSync(join(root, 'site/lib/pro-themes.ts'), 'utf8');
  for (const theme of ['glass', 'brutalism', 'mouve'])
    expect(loader).toContain(`@heroui-pro/react/themes/${theme}`);
  const css = readFileSync(join(root, 'site/styles.css'), 'utf8');
  expect(css).not.toContain('@heroui-pro/react/themes/brutalism');
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const proDevDependency = pkg.devDependencies['@heroui-pro/react'];
  if (proDevDependency !== undefined) {
    expect(proDevDependency).toMatch(/^\^?1\./);
  }
  expect(pkg.dependencies['@heroui-pro/react']).toBeUndefined();
  expect(pkg.optionalDependencies?.['@heroui-pro/react']).toBeUndefined();
});

test('official theme activation supports arbitrary names and keeps the dark class', () => {
  expect(themeDataTheme('default', 'light')).toBe('light');
  expect(themeDataTheme('default', 'dark')).toBe('dark');
  expect(themeDataTheme('glass', 'light')).toBe('glass-light');
  expect(themeDataTheme('glass', 'dark')).toBe('glass-dark');
  expect(themeDataTheme('acme-design-system', 'dark')).toBe(
    'acme-design-system-dark'
  );
  expect(themeVariantClass('default', 'dark')).toBeNull();
  expect(themeVariantClass('glass', 'dark')).toBe('glass-dark');
  expect(normalizePresetName('acme-design-system')).toBe('acme-design-system');
  expect(normalizePresetName('bad name')).toBeNull();
});

test('query and config activation accept any exported theme name', () => {
  expect(parseThemeQuery('?design-system=acme&scheme=dark')).toEqual({
    preset: 'acme',
    mode: 'dark',
  });
  expect(parseThemeQuery('?theme=glass')).toEqual({ preset: 'glass' });
  expect(parseThemeQuery('?theme=dark')).toEqual({ mode: 'dark' });
  expect(parseThemeQuery('?design-system=default')).toEqual({
    preset: 'default',
  });
});

test('default and Pro export fixtures keep the official selector contracts', () => {
  const fallback = readFileSync(
    join(root, 'tests/fixtures/default-export.css'),
    'utf8'
  );
  expect(fallback).toContain(':root,');
  expect(fallback).toContain('.light,');
  expect(fallback).toContain('.dark,');
  expect(fallback).toContain('[data-theme="light"]');
  expect(fallback).toContain('[data-theme="dark"]');
  expect(fallback).toContain('--radius:');
  expect(fallback).toContain('--field-radius:');
  expect(fallback).toContain('--spacing:');
  expect(fallback).toContain('--font-sans:');
  expect(fallback).toContain('--font-heading:');
  expect(fallback).toContain('@layer components');
  const pro = readFileSync(
    join(root, 'tests/fixtures/pro-glass-export.css'),
    'utf8'
  );
  expect(pro).toContain('html.glass-light');
  expect(pro).toContain('html[data-theme="glass-light"]');
  expect(pro).toContain('html.glass-dark');
  expect(pro).toContain('html[data-theme="glass-dark"]');
  expect(pro).toContain('--glass-blur:');
});

test('docs aliases derive radii and surfaces from HeroUI tokens', () => {
  const css = readFileSync(join(root, 'site/docs-theme.css'), 'utf8');
  expect(css).toContain('--docs-frame-radius: calc(var(--radius)');
  expect(css).toContain('--docs-stage-radius: calc(var(--radius)');
  expect(css).toContain('--docs-panel-radius: calc(var(--radius)');
  expect(css).toContain('--docs-popover: var(--overlay);');
  expect(css).toContain('--docs-divider: var(--separator);');
  expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  expect(css).not.toMatch(/oklch\(/);
});

test('retained palette files use official theme selectors without high specificity', () => {
  for (const preset of ['default', 'sky', 'lavender', 'mint', 'rabbit']) {
    const css = readFileSync(
      join(root, `site/theme-palettes/${preset}.css`),
      'utf8'
    );
    expect(css).toContain(':where(html[data-theme=');
    expect(css).not.toContain('data-theme-preset');
  }
  expect(() => readFileSync(join(root, 'site/themes.css'), 'utf8')).toThrow();
  expect(() =>
    readFileSync(join(root, 'site/themes-bold.css'), 'utf8')
  ).toThrow();
});

test('editor theme headings consume the heading font token', () => {
  const source = readFileSync(join(root, 'src/theme.ts'), 'utf8');
  expect(source).toContain('var(--font-heading,var(--font-sans))');
  expect(source).not.toContain('font-family: Inter');
});
