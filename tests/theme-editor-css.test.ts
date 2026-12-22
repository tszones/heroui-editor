import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  exportCustomThemeCss,
  parseDesignSystemCss,
} from '../site/lib/theme-editor.ts';

const root = join(import.meta.dir, '..');
const fixtureDefault = readFileSync(
  join(root, 'tests/fixtures/default-export.css'),
  'utf8'
);
const fixtureGlass = readFileSync(
  join(root, 'tests/fixtures/pro-glass-export.css'),
  'utf8'
);

function parseOk(source: string) {
  const result = parseDesignSystemCss(source);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error('import failed');
  return result;
}

describe('default export fixture', () => {
  test('imports tokens, aliases, :root inheritance and overrides', () => {
    const result = parseOk(fixtureDefault);
    expect(result.state.light['--accent']).toBe('oklch(0.55 0.19 32)');
    expect(result.state.light['--radius']).toBe('0.25rem');
    expect(result.state.light['--field-radius']).toBe('0.5rem');
    expect(result.state.light['--spacing']).toBe('0.3125rem');
    expect(result.state.light['--field-border-width']).toBe('3px');
    expect(result.state.light['--border-width-field']).toBe('3px');
    expect(result.state.light['--font-heading']).toBe(
      '"Export Heading", Georgia, serif'
    );
    expect(result.state.light['--surface-shadow']).toBe(
      '0 7px 14px oklch(0.35 0.06 60 / 0.18)'
    );
    expect(result.state.light['--glass-blur']).toBe('11px');
    expect(result.state.dark['--background']).toBe('oklch(0.18 0.015 55)');
    expect(result.state.dark['--accent']).toBe('oklch(0.75 0.16 45)');
    expect(result.state.dark['--spacing']).toBe('0.3125rem');
    expect(result.state.dark['--font-sans']).toBe(
      '"Export Body", ui-sans-serif, sans-serif'
    );
    expect(result.state.customCss).toContain('@font-face');
    expect(result.state.customCss).toContain('@layer components');
    expect(result.state.customCss).toContain('.button');
    expect(result.warnings).toEqual([]);
  });

  test('exports compatible Web CSS and round-trips through import', () => {
    const imported = parseOk(fixtureDefault);
    const exported = exportCustomThemeCss(imported.state);
    expect(exported).toContain(':root,\n.light,\n.default,');
    expect(exported).toContain('[data-theme="light"]');
    expect(exported).toContain('.dark,\n[data-theme="dark"]');
    expect(exported).toContain('--accent: oklch(0.55 0.19 32);');
    expect(exported).toContain('--glass-blur: 11px;');
    expect(exported).toContain('--glass-blur: 13px;');
    expect(exported).toContain('@layer components');
    expect(exported).not.toContain('data-theme-preset');
    const reparsed = parseOk(exported);
    expect(reparsed.state.light).toEqual(imported.state.light);
    expect(reparsed.state.dark).toEqual(imported.state.dark);
    expect(reparsed.state.customCss).toContain('@layer components');
  });
});

describe('Pro glass fixture', () => {
  test('imports html.<theme>-light/dark selectors independently', () => {
    const result = parseOk(fixtureGlass);
    expect(result.state.light['--radius']).toBe('1rem');
    expect(result.state.light['--field-radius']).toBe('2rem');
    expect(result.state.light['--glass-blur']).toBe('20px');
    expect(result.state.dark['--glass-blur']).toBe('36px');
    expect(result.state.dark['--background']).toBe('oklch(0.22 0.03 260)');
    expect(result.state.dark['--accent']).toBe('oklch(0.82 0.1 255)');
  });

  test('maps Pro imports and ignores external imports', () => {
    const mapped = parseOk(
      `@import "@heroui-pro/react/themes/glass";\n${fixtureGlass}`
    );
    expect(mapped.designSystem).toBe('glass');
    expect(mapped.warnings).toEqual([]);
    const external = parseOk(
      `@import url("https://fonts.example.test/x.css");\n${fixtureGlass}`
    );
    expect(external.warnings).toContain('external-import-ignored');
    expect(external.state.customCss).not.toContain('fonts.example.test');
    const unknown = parseOk(
      '@import "@heroui-pro/react/themes/acme";\n:root { --accent: red; }'
    );
    expect(unknown.designSystem).toBe('acme');
    expect(unknown.warnings).toContain('unknown-pro-import');
  });
});

describe('import validation and nesting', () => {
  test('rejects empty and malformed CSS with readable error codes', () => {
    expect(parseDesignSystemCss('')).toEqual({ ok: false, error: 'empty' });
    expect(parseDesignSystemCss('   ')).toEqual({ ok: false, error: 'empty' });
    expect(parseDesignSystemCss('a { color: red')).toEqual({
      ok: false,
      error: 'invalid',
    });
    expect(parseDesignSystemCss('@charset "UTF-8";')).toEqual({
      ok: false,
      error: 'no-tokens',
    });
  });

  test('applies tokens from rules nested inside @layer base', () => {
    const result = parseOk(`
      @layer base {
        :root, .light { --accent: oklch(0.6 0.2 10); }
        .dark { --accent: oklch(0.8 0.1 10); }
        .button { font-weight: 600; }
      }
    `);
    expect(result.state.light['--accent']).toBe('oklch(0.6 0.2 10)');
    expect(result.state.dark['--accent']).toBe('oklch(0.8 0.1 10)');
    expect(result.state.customCss).toContain('@layer base');
    expect(result.state.customCss).toContain('.button');
    expect(result.state.customCss).not.toContain('--accent');
  });
});
