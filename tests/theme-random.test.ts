import { describe, expect, test } from 'bun:test';
import {
  accentEdit,
  backgroundEdit,
  customThemeShareUrl,
  FONT_CHOICES,
  normalizeCustomThemeState,
  parseOklch,
  RADIUS_CHOICES,
  randomThemeTokens,
  readCustomThemeFromSearch,
} from '../site/lib/theme-editor.ts';

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let next = state;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function lightness(value: string | undefined): number {
  const parsed = parseOklch(value ?? '');
  if (!parsed) throw new Error(`expected oklch, received ${value ?? ''}`);
  return parsed.l;
}

function expectAccentInRange(value: string | undefined) {
  const accent = parseOklch(value ?? '');
  if (!accent) throw new Error('expected accent');
  expect(accent.c).toBeLessThanOrEqual(0.2);
  expect(accent.c).toBeGreaterThanOrEqual(0.06);
}

describe('random theme tokens', () => {
  test('builds readable legal light and dark values that vary by seed', () => {
    const first = normalizeCustomThemeState(randomThemeTokens(mulberry32(1)));
    const second = normalizeCustomThemeState(randomThemeTokens(mulberry32(2)));
    expect(JSON.stringify(first)).not.toBe(JSON.stringify(second));
    expect(JSON.stringify(randomThemeTokens(mulberry32(4)))).toBe(
      JSON.stringify(randomThemeTokens(mulberry32(4)))
    );
    for (const theme of [first, second]) {
      expect(
        lightness(theme.light['--background']) -
          lightness(theme.light['--foreground'])
      ).toBeGreaterThan(0.65);
      expect(
        lightness(theme.dark['--foreground']) -
          lightness(theme.dark['--background'])
      ).toBeGreaterThan(0.7);
      expectAccentInRange(theme.light['--accent']);
      expect(
        (RADIUS_CHOICES as readonly string[]).includes(
          theme.light['--radius'] ?? ''
        )
      ).toBe(true);
      expect(theme.light['--radius']).toBe(theme.dark['--radius']);
      expect(theme.light['--field-radius']).toBe('calc(var(--radius) * 1.5)');
      expect(FONT_CHOICES.map((choice) => choice.value)).toContain(
        theme.light['--font-sans']
      );
      expect(
        Math.abs(
          lightness(theme.light['--accent']) -
            lightness(theme.light['--accent-foreground'])
        )
      ).toBeGreaterThan(0.35);
      expect(
        Math.abs(
          lightness(theme.dark['--danger']) -
            lightness(theme.dark['--danger-foreground'])
        )
      ).toBeGreaterThan(0.3);
    }
  });

  test('repeated random calls are not stuck on one accent', () => {
    const accents = new Set(
      Array.from({ length: 5 }, () => randomThemeTokens().light['--accent'])
    );
    expect(accents.size).toBeGreaterThan(1);
  });

  test('core edits stay in gamut and share round-trips', () => {
    const accent = accentEdit('light', 140, 0.14, 0.52);
    const background = backgroundEdit(0.16, 140);
    expect(parseOklch(accent['--accent'] ?? '')?.h).toBeCloseTo(140, 0);
    expect(lightness(background['--foreground'])).toBeGreaterThan(
      lightness(background['--background'])
    );
    const theme = randomThemeTokens(mulberry32(9));
    const state = normalizeCustomThemeState({ ...theme, customCss: '' });
    const url = customThemeShareUrl(state, 'https://editor.test/themes');
    const decoded = readCustomThemeFromSearch(new URL(url).search);
    expect(decoded?.light['--accent']).toBe(state.light['--accent']);
    expect(decoded?.dark['--background']).toBe(state.dark['--background']);
    expect(decoded?.light['--font-sans']).toBe(state.light['--font-sans']);
  });
});
