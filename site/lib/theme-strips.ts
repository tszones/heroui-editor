import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { editableTokens, type ThemeCatalog } from './theme-catalog.ts';
import { DESIGN_PRESETS, LEGACY_PRESETS } from './theme-presets.ts';

/**
 * Theme tokens for the landing poster, read at build time from the same
 * stylesheets the site switches between. A strip lives inside a page that has
 * its own theme, so each rule repeats every token the poster paints with.
 */
export const STRIP_THEMES = [
  { preset: 'default', mode: 'light' },
  { preset: 'sky', mode: 'light' },
  { preset: 'mint', mode: 'dark' },
  { preset: 'mouve', mode: 'light' },
  { preset: 'brutalism', mode: 'light' },
] as const;

/** Stands in for a Pro theme when the optional package is not installed. */
const OSS_FALLBACK = {
  mouve: { preset: 'lavender', mode: 'light' },
  brutalism: { preset: 'lavender', mode: 'dark' },
} as const;

export interface StripTheme {
  preset: string;
  mode: 'light' | 'dark';
}

const TOKENS = [
  '--background',
  '--foreground',
  '--surface',
  '--surface-secondary',
  '--muted',
  '--default',
  '--accent',
  '--accent-foreground',
  '--border',
  '--separator',
  '--warning',
  '--radius',
  '--surface-shadow',
  '--font-sans',
  '--font-display',
];

type Declarations = Map<string, string>;

/** Merges every rule whose selector list contains one of `selectors`. */
export function collectTokens(
  css: string,
  selectors: readonly string[],
  into: Declarations = new Map()
): Declarations {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, head, body] of source.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    const list = head.split(',').map((part) => part.trim());
    if (!list.some((part) => selectors.includes(part))) continue;
    for (const entry of body.split(';')) {
      const at = entry.indexOf(':');
      const name = entry.slice(0, at).trim();
      if (at > 0 && name.startsWith('--'))
        into.set(name, entry.slice(at + 1).trim());
    }
  }
  return into;
}

/** Follows `var()` references so the emitted rule stands on its own. */
export function closeOver(tokens: Declarations, names: readonly string[]) {
  const wanted = new Set<string>();
  const visit = (name: string) => {
    const value = tokens.get(name);
    if (value === undefined || wanted.has(name)) return;
    wanted.add(name);
    for (const [, reference] of value.matchAll(/var\((--[\w-]+)/g))
      visit(reference);
  };
  names.forEach(visit);
  return [...wanted].map((name) => [name, tokens.get(name) ?? ''] as const);
}

export function stripId({ preset, mode }: StripTheme) {
  return `${preset}-${mode}`;
}

function stripSources(root: string) {
  const require = createRequire(join(root, 'package.json'));
  const heroui = dirname(require.resolve('@heroui/styles/package.json'));
  const read = (path: string) => readFileSync(path, 'utf8');
  const palette = (name: string) =>
    join(root, 'site/theme-palettes', `${name}.css`);
  let pro = '';
  try {
    pro = dirname(require.resolve('@heroui-pro/react/package.json'));
  } catch {
    // The open-source export builds without the licensed package.
  }
  const proTheme = (name: string) =>
    join(pro, 'dist/css/themes', name, 'index.css');
  return {
    base: read(join(heroui, 'dist/themes/default/variables.css')),
    site: read(join(root, 'site/defaults.css')),
    accentText: accentText(read(join(root, 'src/accent-text.css'))),
    palette: (name: string) => read(palette(name)),
    hasPalette: (name: string) => existsSync(palette(name)),
    pro: (name: string) => read(proTheme(name)),
    hasPro: (name: string) => pro !== '' && existsSync(proTheme(name)),
  };
}

type StripSources = ReturnType<typeof stripSources>;

/** Every token one theme defines, in the order the site's cascade applies them. */
function themeTokens(sources: StripSources, theme: StripTheme): Declarations {
  const id = stripId(theme);
  const tokens = collectTokens(sources.site, [':root']);
  collectTokens(
    sources.base,
    [':root', `[data-theme="${theme.mode}"]`],
    tokens
  );
  const paletteRule = (name: string) => [`:where(html[data-theme="${name}"])`];
  collectTokens(sources.palette('default'), paletteRule(theme.mode), tokens);
  if (sources.hasPalette(theme.preset))
    collectTokens(sources.palette(theme.preset), paletteRule(id), tokens);
  else {
    // The Pro files disagree on whether the selector names the element.
    const selectors = [`[data-theme=${id}]`, `html[data-theme=${id}]`];
    collectTokens(sources.pro(theme.preset), selectors, tokens);
    collectTokens(sources.palette('pro-contrast'), paletteRule(id), tokens);
  }
  tokens.set(
    '--font-display',
    tokens.get('--brutalism-font-display') ?? 'var(--landing-display)'
  );
  return tokens;
}

/**
 * The core derives its text accent where a theme is set, so a strip repeats the
 * derivation next to its own accent.
 */
function accentText(source: string) {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
  return css
    .slice(css.indexOf('{') + 1, css.lastIndexOf('}'))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripRule(
  theme: StripTheme,
  tokens: Declarations,
  accentText: string
) {
  const body = closeOver(tokens, TOKENS)
    .map(([name, value]) => `${name}:${value}`)
    .join(';');
  return `[data-strip="${stripId(theme)}"]{color-scheme:${theme.mode};${body};${accentText}}`;
}

export function resolveStrips(root: string) {
  const sources = stripSources(root);
  const themes = STRIP_THEMES.map((theme): StripTheme => {
    const { preset } = theme;
    if (sources.hasPalette(preset) || sources.hasPro(preset)) return theme;
    return OSS_FALLBACK[preset as keyof typeof OSS_FALLBACK];
  });
  const css = themes.map((theme) =>
    stripRule(theme, themeTokens(sources, theme), sources.accentText)
  );
  return { themes, css: css.join('\n') };
}

/** Every installed theme in both modes: strip rules plus editable values. */
export function resolveCatalog(root: string) {
  const sources = stripSources(root);
  const presets = [...DESIGN_PRESETS, ...LEGACY_PRESETS].filter(
    (preset) => sources.hasPalette(preset) || sources.hasPro(preset)
  );
  const css: string[] = [];
  const values: ThemeCatalog = {};
  for (const preset of presets) {
    const read = (mode: StripTheme['mode']) => {
      const tokens = themeTokens(sources, { preset, mode });
      css.push(stripRule({ preset, mode }, tokens, sources.accentText));
      return editableTokens(tokens, mode);
    };
    values[preset] = { light: read('light'), dark: read('dark') };
  }
  return { values, css: css.join('\n') };
}

const MODULE = 'virtual:theme-strips';
const CATALOG = 'virtual:theme-catalog';

export function themeStripsPlugin(root: string): Plugin {
  const load: Record<string, () => string> = {
    [MODULE]: () =>
      `export default ${JSON.stringify(resolveStrips(root).themes)};`,
    [`${MODULE}.css`]: () => resolveStrips(root).css,
    [CATALOG]: () =>
      `export default ${JSON.stringify(resolveCatalog(root).values)};`,
    [`${CATALOG}.css`]: () => resolveCatalog(root).css,
  };
  return {
    name: 'editor-theme-strips',
    resolveId(id) {
      if (Object.hasOwn(load, id)) return `\0${id}`;
    },
    load(id) {
      if (id.startsWith('\0')) return load[id.slice(1)]?.();
    },
  };
}
