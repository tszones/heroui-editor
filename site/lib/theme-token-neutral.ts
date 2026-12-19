/**
 * Neutral surfaces and coordinated random themes. Raw OKLCH stays here.
 */
import type { ThemeTokenMap, ThemeTokenMode } from './theme-token-defs.ts';
import {
  accentEdit,
  FONT_CHOICES,
  fontEdit,
  formatOklch,
  RADIUS_CHOICES,
  radiusEdit,
} from './theme-token-scale.ts';

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function unit(random: () => number): number {
  const value = random();
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= 1) return 0.999999;
  return value;
}

function neutralTokens(hue: number, backgroundL: number): ThemeTokenMap {
  const l = clamp(backgroundL, 0.08, 0.99);
  const dark = l < 0.55;
  const fg = dark ? 0.98 : 0.2;
  const muted = dark ? 0.76 : 0.42;
  const surface = dark ? clamp(l + 0.06, 0.14, 0.34) : clamp(l + 0.02, 0.94, 1);
  const secondary = dark
    ? clamp(surface + 0.045, 0, 0.42)
    : clamp(l - 0.035, 0.9, 0.97);
  const tertiary = dark
    ? clamp(secondary + 0.03, 0, 0.48)
    : clamp(secondary - 0.02, 0.86, 0.96);
  const border = dark ? clamp(l + 0.16, 0.2, 0.4) : clamp(l - 0.08, 0.82, 0.92);
  const separator = dark
    ? clamp(l + 0.12, 0.18, 0.36)
    : clamp(l - 0.05, 0.86, 0.94);
  const chroma = dark ? 0.012 : 0.01;
  const ink = formatOklch(fg, dark ? 0.004 : 0.012, hue);
  const mutedColor = formatOklch(muted, 0.02, hue);
  const field = dark ? clamp(surface - 0.01, 0.1, 0.32) : 0.995;
  return {
    '--background': formatOklch(l, chroma, hue),
    '--foreground': ink,
    '--surface': formatOklch(surface, chroma * 0.7, hue),
    '--surface-foreground': 'var(--foreground)',
    '--surface-secondary': formatOklch(secondary, chroma, hue),
    '--surface-tertiary': formatOklch(tertiary, chroma, hue),
    '--overlay': formatOklch(surface, chroma * 0.7, hue),
    '--overlay-foreground': 'var(--foreground)',
    '--default': formatOklch(dark ? secondary : 0.94, chroma, hue),
    '--default-foreground': ink,
    '--muted': mutedColor,
    '--field-background': formatOklch(field, dark ? chroma : 0, hue),
    '--field-foreground': ink,
    '--field-placeholder': mutedColor,
    '--field-border': 'transparent',
    '--segment': formatOklch(
      dark ? clamp(surface + 0.12, 0, 0.5) : 1,
      dark ? 0.01 : 0,
      hue
    ),
    '--scrollbar': formatOklch(fg, 0.01, hue, 0.18),
    '--border': formatOklch(border, 0.008, hue),
    '--separator': formatOklch(separator, 0.006, hue),
  };
}

export function backgroundEdit(lightness: number, hue: number): ThemeTokenMap {
  return neutralTokens(hue, lightness);
}

function pick<T>(items: readonly T[], random: () => number, fallback: T): T {
  return (
    items[
      Math.min(items.length - 1, Math.floor(unit(random) * items.length))
    ] ?? fallback
  );
}

/** Coordinated light and dark tokens. `random` must return values in [0, 1). */
export function randomThemeTokens(
  random: () => number = Math.random
): Record<ThemeTokenMode, ThemeTokenMap> {
  const hue = unit(random) * 360;
  const accentHue = (hue + (unit(random) - 0.5) * 36 + 360) % 360;
  const accentC = 0.11 + unit(random) * 0.06;
  const radius = pick(RADIUS_CHOICES, random, '0.5rem');
  const font = pick(FONT_CHOICES, random, FONT_CHOICES[0]).value;
  const light = {
    ...neutralTokens(hue, 0.95 + unit(random) * 0.035),
    ...accentEdit('light', accentHue, accentC, 0.5 + unit(random) * 0.08),
    ...radiusEdit(radius),
    ...fontEdit(font),
  };
  const dark = {
    ...neutralTokens(hue, 0.1 + unit(random) * 0.07),
    ...accentEdit('dark', accentHue, accentC, 0.68 + unit(random) * 0.08),
    ...radiusEdit(radius),
    ...fontEdit(font),
  };
  return { light, dark };
}
