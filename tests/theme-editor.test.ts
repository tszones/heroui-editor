import { describe, expect, test } from 'bun:test';
import {
  customThemeShareUrl,
  DEFAULT_TOKEN_VALUES,
  decodeCustomTheme,
  defaultTokenValue,
  encodeCustomTheme,
  isEmptyCustomTheme,
  normalizeCustomThemeState,
  normalizeTokenValue,
  readCustomThemeFromSearch,
  sanitizeCustomCss,
  THEME_TOKEN_GROUPS,
  THEME_TOKEN_ORDER,
  tokenKind,
  withoutTokenValue,
  withTokenValue,
} from '../site/lib/theme-editor.ts';

function encodeRawState(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

describe('theme editor tokens', () => {
  test('every editable token has defaults in both modes', () => {
    for (const mode of ['light', 'dark'] as const) {
      for (const token of THEME_TOKEN_ORDER) {
        expect(defaultTokenValue(mode, token).length).toBeGreaterThan(0);
        expect(DEFAULT_TOKEN_VALUES[mode][token]).toBeDefined();
      }
    }
    expect(THEME_TOKEN_GROUPS.map((group) => group.id)).toEqual([
      'surfaces',
      'accents',
      'fields',
      'shape',
      'type',
      'effects',
    ]);
    expect(tokenKind('--accent')).toBe('color');
    expect(tokenKind('--radius')).toBe('length');
    expect(tokenKind('--font-sans')).toBe('text');
  });

  test('normalizes stored state and keeps field-border aliases', () => {
    const normalized = normalizeCustomThemeState({
      light: {
        '--accent': ' oklch(0.5 0.1 20) ',
        '--border-width-field': '3px',
        '--bad name': '1px',
        '--bad-value': 'red; blue',
      },
      dark: { '--background': 'oklch(0.1 0 0)' },
      customCss: '@import "https://bad.test/x.css";\n.x { color: red }',
    });
    expect(normalized.light['--accent']).toBe('oklch(0.5 0.1 20)');
    expect(normalized.light['--field-border-width']).toBe('3px');
    expect(normalized.light['--border-width-field']).toBe('3px');
    expect(normalized.light['--bad name']).toBeUndefined();
    expect(normalized.light['--bad-value']).toBeUndefined();
    expect(normalized.customCss).toBe('.x { color: red }');
    expect(isEmptyCustomTheme(normalizeCustomThemeState('nope'))).toBe(true);
  });

  test('updates and clears field-border aliases together', () => {
    const base = normalizeCustomThemeState({
      light: { '--border-width-field': '3px' },
    });
    const updated = withTokenValue(
      base,
      'light',
      '--field-border-width',
      '2px'
    );
    expect(updated.light['--field-border-width']).toBe('2px');
    expect(updated.light['--border-width-field']).toBe('2px');
    const cleared = withoutTokenValue(updated, 'light', '--field-border-width');
    expect(cleared.light['--field-border-width']).toBeUndefined();
    expect(cleared.light['--border-width-field']).toBeUndefined();
    expect(
      withTokenValue(updated, 'light', '--accent', 'bad;value').light
    ).toEqual(updated.light);
  });
});

describe('token normalization', () => {
  test('normalizes token values and strips unsafe sequences', () => {
    expect(normalizeTokenValue('  oklch(0.5 0.1 20)  ')).toBe(
      'oklch(0.5 0.1 20)'
    );
    expect(normalizeTokenValue('0  1px\n2px')).toBe('0 1px 2px');
    expect(normalizeTokenValue('red; color: blue')).toBeNull();
    expect(normalizeTokenValue('</style>')).toBeNull();
    expect(normalizeTokenValue('   ')).toBeNull();
    expect(
      sanitizeCustomCss('@import "https://x.test/a.css";\n.a { color: red }')
    ).toBe('.a { color: red }');
    expect(sanitizeCustomCss('</style><script>x</script>')).not.toContain(
      '</style'
    );
  });
});

describe('share links', () => {
  test('encodes and decodes URL-safe state', () => {
    const state = normalizeCustomThemeState({
      light: { '--accent': 'oklch(0.5 0.1 20)', '--radius': '1rem' },
      dark: { '--accent': 'oklch(0.8 0.1 20)' },
      customCss: '.x { letter-spacing: 0.02em; }',
    });
    const encoded = encodeCustomTheme(state);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(encoded).not.toContain('=');
    expect(decodeCustomTheme(encoded)).toEqual(state);
    expect(decodeCustomTheme('not-base64!')).toBeNull();
    expect(decodeCustomTheme(encodeRawState('{"x":1}'))).toBeNull();
  });

  test('updates custom theme query parameter on share URLs', () => {
    const state = normalizeCustomThemeState({
      light: { '--accent': 'oklch(0.5 0.1 20)' },
    });
    const url = customThemeShareUrl(
      state,
      'https://heroui-editor.tszones.com/zh-CN/themes?custom=old'
    );
    expect(url).toStartWith(
      'https://heroui-editor.tszones.com/zh-CN/themes?custom='
    );
    expect(readCustomThemeFromSearch(new URL(url).search)).toEqual(state);
    expect(readCustomThemeFromSearch('?custom=bad')).toBeNull();
  });

  test('a shared theme cannot load files from another host', () => {
    const read = (light: Record<string, string>, customCss: string) =>
      decodeCustomTheme(
        encodeRawState(JSON.stringify({ v: 1, light, dark: {}, customCss }))
      );
    for (const css of [
      '.a { background: url(https://files.example/a.png) }',
      '.a { background: URL( "//files.example/a.png" ) }',
      '.a { background: \\75rl(https://files.example/a.png) }',
      '.a { background: image-set("https://files.example/a.png" 1x) }',
      '@imp<style>ort "https://files.example/a.css";',
    ])
      expect(read({ '--accent': 'red' }, css)).toEqual({
        light: { '--accent': 'red' },
        dark: {},
        customCss: '',
      });
    expect(
      read({ '--background-gradient': 'url(https://files.example/a.png)' }, '')
        ?.light
    ).toEqual({});
    const local =
      '.a { background: url("data:image/png;base64,AA=="); filter: url(#soft) }';
    expect(read({}, local)?.customCss).toBe(local);
  });
});
