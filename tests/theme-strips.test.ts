import { describe, expect, test } from 'bun:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripBounds } from '../site/components/landing/strip-bounds.ts';
import { labToOklch } from '../site/lib/theme-catalog.ts';
import { parseOklch } from '../site/lib/theme-editor.ts';
import {
  collectTokens,
  resolveCatalog,
  resolveStrips,
  STRIP_THEMES,
} from '../site/lib/theme-strips.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const painted = ['--background', '--foreground', '--surface', '--accent'];

describe('landing theme strips', () => {
  test('every strip carries its own colours, radius and fonts', () => {
    const { themes, css } = resolveStrips(root);
    expect(themes).toHaveLength(STRIP_THEMES.length);
    for (const { preset, mode } of themes) {
      const rule = css.split(`[data-strip="${preset}-${mode}"]`)[1] ?? '';
      const body = rule.slice(0, rule.indexOf('}'));
      for (const token of [...painted, '--radius', '--font-sans'])
        expect(body, `${preset} ${token}`).toContain(`${token}:`);
    }
  });

  test('strips differ from each other', () => {
    const { css } = resolveStrips(root);
    const accents = [...css.matchAll(/--accent:([^;]+);/g)].map(([, v]) => v);
    expect(new Set(accents).size).toBeGreaterThan(3);
  });

  test('no strip is named after another company', () => {
    const brands = /netflix|uber|spotify|coinbase|airbnb|discord|rabbit/;
    for (const { preset } of STRIP_THEMES) expect(preset).not.toMatch(brands);
  });

  test('later rules win and unrelated selectors are ignored', () => {
    const css =
      '/* --accent: no */ .a,.b{--accent: one;--radius: 1px} .c{--accent: two} .b{--accent: three}';
    const tokens = collectTokens(css, ['.b']);
    expect(tokens.get('--accent')).toBe('three');
    expect(tokens.get('--radius')).toBe('1px');
  });

  test('a package root without stylesheets fails loudly', () => {
    const empty = mkdtempSync(join(tmpdir(), 'strips-'));
    expect(() => resolveStrips(empty)).toThrow();
  });
});

describe('theme catalog', () => {
  const { values, css } = resolveCatalog(root);

  test('covers every theme in both modes', () => {
    expect(Object.keys(values).length).toBeGreaterThanOrEqual(11);
    for (const preset of Object.keys(values))
      for (const mode of ['light', 'dark'])
        expect(css).toContain(`[data-strip="${preset}-${mode}"]`);
  });

  test('every accent ends in a readable colour', () => {
    for (const [preset, { light }] of Object.entries(values)) {
      const accent = light['--accent'] ?? '';
      // Brutalism points its accent at the text colour.
      const target = /^var\((--[\w-]+)\)$/.exec(accent)?.[1];
      const color = target ? light[target] : accent;
      expect(parseOklch(color ?? ''), preset).toBeTruthy();
    }
  });

  test('Lab converts to OKLCH', () => {
    const white = labToOklch(100, 0, 0);
    expect(white.l).toBeCloseTo(1, 3);
    expect(white.c).toBeCloseTo(0, 3);
  });
});

describe('strip widths', () => {
  const layout = (active: number | null) =>
    [0, 1, 2, 3, 4].map((index) => stripBounds(index, active, 5));

  test.each([
    null,
    0,
    2,
    4,
  ])('strips tile the poster with %p open', (active) => {
    const strips = layout(active);
    strips.forEach((strip, index) => {
      const next = strips[index + 1]?.left ?? 100;
      expect(strip.left + strip.width).toBeCloseTo(next, 6);
    });
  });

  test('the open strip is the widest', () => {
    const widths = layout(2).map(({ width }) => width);
    expect(Math.max(...widths)).toBe(widths[2] as number);
    expect(widths[0]).toBe(widths[4] as number);
  });
});
