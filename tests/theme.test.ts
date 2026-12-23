import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applyTheme,
  parseStoredTheme,
  presetLabel,
  readThemeFromDocument,
  resolveThemeMode,
  THEME_MODES,
  THEME_NAMED_CLASSES,
  THEME_PRESETS,
  type ThemeRoot,
  themeDataTheme,
  themeState,
  themeVariantClass,
} from '../site/lib/theme.ts';
import { renderThemeHtml } from '../site/lib/theme-html.ts';
import { DESIGN_PRESETS } from '../site/lib/theme-presets.ts';

function fakeRoot(): { root: ThemeRoot; classes: Set<string> } {
  const classes = new Set<string>();
  const root: ThemeRoot = {
    classList: {
      add: (...tokens) => {
        for (const token of tokens) classes.add(token);
      },
      remove: (...tokens) => {
        for (const token of tokens) classes.delete(token);
      },
    },
    dataset: {},
    style: { colorScheme: '' },
  };
  return { root, classes };
}

test('parses stored JSON and legacy light/dark values', () => {
  expect(parseStoredTheme(null)).toEqual({
    preset: 'default',
    mode: 'system',
  });
  expect(parseStoredTheme('dark')).toEqual({
    preset: 'default',
    mode: 'dark',
  });
  expect(parseStoredTheme('light')).toEqual({
    preset: 'default',
    mode: 'light',
  });
  expect(
    parseStoredTheme(JSON.stringify({ preset: 'glass', mode: 'dark' }))
  ).toEqual({ preset: 'glass', mode: 'dark' });
  expect(parseStoredTheme('not-json')).toEqual({
    preset: 'default',
    mode: 'system',
  });
  expect(
    parseStoredTheme(JSON.stringify({ preset: 'acme-design', mode: 'sepia' }))
  ).toEqual({ preset: 'acme-design', mode: 'system' });
  expect(parseStoredTheme('glass-dark')).toEqual({
    preset: 'glass',
    mode: 'dark',
  });
});

test('resolves system mode from the OS preference', () => {
  expect(resolveThemeMode('system', true)).toBe('dark');
  expect(resolveThemeMode('system', false)).toBe('light');
  expect(resolveThemeMode('light', true)).toBe('light');
  expect(resolveThemeMode('dark', false)).toBe('dark');
  expect(THEME_PRESETS).toHaveLength(14);
  expect(THEME_PRESETS).toEqual(
    expect.arrayContaining([
      'default',
      'glass',
      'brutalism',
      'mouve',
      'sky',
      'rabbit',
    ])
  );
  expect(THEME_MODES).toEqual(['light', 'dark', 'system']);
  expect(presetLabel('mouve')).toBe('Mouve');
});

test('synchronizes the HeroUI classes and data-theme for every preset', () => {
  expect(themeVariantClass('default', 'dark')).toBeNull();
  expect(themeDataTheme('default', 'dark')).toBe('dark');
  expect(themeDataTheme('glass', 'light')).toBe('glass-light');

  const { root, classes } = fakeRoot();
  const darkMouve = themeState({ preset: 'mouve', mode: 'dark' }, false);
  applyTheme(root, darkMouve);
  expect([...classes].sort()).toEqual(['dark', 'mouve', 'mouve-dark']);
  expect(readThemeFromDocument(root)).toEqual(darkMouve);
  expect(root.dataset.theme).toBe('mouve-dark');
  expect(root.dataset.themePreset).toBe('mouve');
  expect(root.dataset.themeMode).toBe('dark');
  expect(root.dataset.themeResolved).toBe('dark');
  expect(root.style.colorScheme).toBe('dark');

  const glassLight = themeState({ preset: 'glass', mode: 'light' }, true);
  applyTheme(root, glassLight);
  expect([...classes].sort()).toEqual(['glass', 'glass-light', 'light']);
  expect(root.dataset.theme).toBe('glass-light');
  expect(root.dataset.themeResolved).toBe('light');
  expect(root.style.colorScheme).toBe('light');
  expect(readThemeFromDocument(root)).toEqual(glassLight);
});

test('ignores incomplete document attributes', () => {
  const { root } = fakeRoot();
  root.dataset.themePreset = 'glass';
  expect(readThemeFromDocument(root)).toBeNull();
  root.dataset.themeMode = 'system';
  root.dataset.themeResolved = 'light';
  expect(readThemeFromDocument(root)).toEqual({
    preset: 'glass',
    mode: 'system',
    resolved: 'light',
  });
});

test('restores palette saturation and removes an old palette when changing themes', () => {
  const { root, classes } = fakeRoot();
  const saved = parseStoredTheme(
    JSON.stringify({ preset: 'sky', mode: 'system', vibrant: true })
  );
  expect(saved).toEqual({ preset: 'sky', mode: 'system', vibrant: true });
  applyTheme(root, themeState(saved, true));
  expect(root.dataset.vibrantPalette).toBe('true');
  expect(readThemeFromDocument(root)?.vibrant).toBe(true);
  applyTheme(root, themeState({ preset: 'glass', mode: 'light' }, false));
  expect(classes.has('sky')).toBe(false);
  expect(classes.has('sky-dark')).toBe(false);
  expect(root.dataset.vibrantPalette).toBe('false');
  expect(
    parseStoredTheme(JSON.stringify({ preset: 'mint', vibrant: 'true' }))
  ).toEqual({ preset: 'mint', mode: 'system' });
});

test('index.html and 404.html theme bootstrap derive from theme-presets.ts', () => {
  const index = renderThemeHtml(
    readFileSync(new URL('../site/index.html', import.meta.url), 'utf8')
  );
  const notFound = renderThemeHtml(
    readFileSync(new URL('../site/public/404.html', import.meta.url), 'utf8')
  );
  const presets = JSON.stringify([...THEME_PRESETS]);
  const named = JSON.stringify([...THEME_NAMED_CLASSES]);
  expect(index).toContain(`const presets = ${presets};`);
  expect(index).toContain(`const named = ${named};`);
  expect(notFound).toContain(`const presets = ${presets};`);
  expect(notFound).not.toContain('__HEROUI_THEME_');
  expect(notFound).not.toContain('__HEROUI_DESIGN_SYSTEM_');
  expect(notFound).not.toContain('data-theme-preset="glass"');
  expect(notFound).toContain('const configured = "default";');
  expect(notFound).toContain('root.classList.add(resolved)');
  expect(index).not.toContain('__HEROUI_THEME_');
  expect(index).not.toContain('__HEROUI_DESIGN_SYSTEM_');
  for (const preset of DESIGN_PRESETS) expect(index).toContain(`"${preset}"`);
});

test('theme menu Edit theme links to the in-site Design System editor', () => {
  const source = readFileSync(
    new URL('../site/components/theme-settings.tsx', import.meta.url),
    'utf8'
  );
  expect(source).toContain("import { Link } from 'wouter';");
  expect(source).toContain('href="/themes"');
  expect(source).not.toContain('themeBuilderUrl');
  expect(source).not.toContain('ArrowUpRight');
  expect(source).not.toContain('target="_blank"');
  expect(source).not.toContain('externalBuilder');
});
