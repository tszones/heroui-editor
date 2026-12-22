/**
 * Accent, type, and radius edits. Raw OKLCH stays in this allowlisted module.
 */

import { labelled } from './theme-label.ts';
import type { ThemeTokenMap, ThemeTokenMode } from './theme-token-defs.ts';
import { defaultTokenValue } from './theme-token-values.ts';

export const RADIUS_CHOICES = [
  '0.25rem',
  '0.5rem',
  '0.75rem',
  '1rem',
  '1.5rem',
] as const;

const OKLCH_VALUE =
  /^oklch\(\s*([0-9.]+)(%?)\s+([0-9.]+)\s+([0-9.]+)(?:\s*\/\s*([0-9.]+)(%?))?\s*\)$/i;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function formatOklch(
  lightness: number,
  chroma: number,
  hue: number,
  alpha?: number
): string {
  const l = round(clamp(lightness, 0, 1), 4);
  const c = round(clamp(chroma, 0, 0.4), 4);
  const h = round(((hue % 360) + 360) % 360, 2);
  const body = `${l} ${c} ${h}`;
  if (alpha === undefined) return `oklch(${body})`;
  return `oklch(${body} / ${round(clamp(alpha, 0, 1), 3)})`;
}

export function parseOklch(
  value: string
): { l: number; c: number; h: number } | null {
  const match = OKLCH_VALUE.exec(value.trim());
  if (!match) return null;
  const rawLight = Number(match[1]);
  const light = match[2] === '%' || rawLight > 1 ? rawLight / 100 : rawLight;
  const chroma = Number(match[3]);
  const hue = Number(match[4]);
  if (![light, chroma, hue].every(Number.isFinite)) return null;
  return { l: clamp(light, 0, 1), c: Math.max(0, chroma), h: hue };
}

export function tokenHue(value: string, fallback: number): number {
  const parsed = parseOklch(value);
  if (!parsed) return fallback;
  return ((parsed.h % 360) + 360) % 360;
}

export function tokenLightness(value: string, fallback: number): number {
  return parseOklch(value)?.l ?? fallback;
}

export function tokenChroma(value: string, fallback: number): number {
  return parseOklch(value)?.c ?? fallback;
}

export function defaultAccentHue(mode: ThemeTokenMode): number {
  return tokenHue(defaultTokenValue(mode, '--accent'), 254);
}

export function defaultBackgroundLightness(mode: ThemeTokenMode): number {
  return tokenLightness(
    defaultTokenValue(mode, '--background'),
    mode === 'dark' ? 0.14 : 0.97
  );
}

export function defaultAccentChroma(mode: ThemeTokenMode): number {
  return tokenChroma(defaultTokenValue(mode, '--accent'), 0.15);
}

export function defaultAccentLightness(mode: ThemeTokenMode): number {
  return tokenLightness(defaultTokenValue(mode, '--accent'), 0.62);
}

export const FONT_CHOICES = [
  {
    id: 'sans',
    value: defaultTokenValue('light', '--font-sans') || 'sans-serif',
  },
  {
    id: 'serif',
    value: 'Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, serif',
  },
  {
    id: 'mono',
    value: defaultTokenValue('light', '--font-mono') || 'monospace',
  },
] as const;

export function fontEdit(stack: string): ThemeTokenMap {
  return {
    '--font-sans': stack,
    '--font-heading': 'var(--font-sans)',
  };
}

function accentTokens(
  mode: ThemeTokenMode,
  hue: number,
  lightness: number,
  chroma: number
): ThemeTokenMap {
  const c = clamp(chroma, 0.06, 0.2);
  const { l, ink, hover } = labelled(clamp(lightness, 0.4, 0.85), c, hue);
  const danger = labelled(mode === 'dark' ? 0.62 : 0.55, 0.16, 25);
  const success = labelled(mode === 'dark' ? 0.7 : 0.52, 0.13, 152);
  const warning = labelled(mode === 'dark' ? 0.82 : 0.78, 0.12, 85);
  return {
    '--accent': formatOklch(l, c, hue),
    '--accent-foreground': formatOklch(ink, 0, 0),
    '--accent-hover': `color-mix(in oklab, var(--accent) 90%, ${formatOklch(hover, 0, 0)})`,
    '--accent-soft': 'color-mix(in oklab, var(--accent) 15%, transparent)',
    '--focus': 'var(--accent)',
    '--link': 'var(--foreground)',
    '--danger': formatOklch(danger.l, 0.16, 25),
    '--danger-foreground': formatOklch(danger.ink, 0, 0),
    '--success': formatOklch(success.l, 0.13, 152),
    '--success-foreground': formatOklch(success.ink, 0, 0),
    '--warning': formatOklch(warning.l, 0.12, 85),
    '--warning-foreground': formatOklch(warning.ink, 0, 0),
  };
}

export function accentEdit(
  mode: ThemeTokenMode,
  hue: number,
  chroma = 0.15,
  lightness = mode === 'dark' ? 0.72 : 0.55
): ThemeTokenMap {
  return accentTokens(mode, hue, lightness, chroma);
}

export function radiusEdit(radius: string): ThemeTokenMap {
  return {
    '--radius': radius,
    '--field-radius': 'calc(var(--radius) * 1.5)',
  };
}

/** ColorSlider input. The library paints the hue track from this value. */
export function hueSliderColor(hue: number): string {
  const h = round(((hue % 360) + 360) % 360, 2);
  return `hsl(${h}, 72%, 52%)`;
}

export function hueFromSliderValue(value: unknown, fallback: number): number {
  if (typeof value === 'string') {
    const match = /^hsl\(\s*([0-9.]+)/i.exec(value.trim());
    const hue = match ? Number(match[1]) : Number.NaN;
    return Number.isFinite(hue) ? hue : fallback;
  }
  if (
    value &&
    typeof value === 'object' &&
    'getChannelValue' in value &&
    typeof value.getChannelValue === 'function'
  ) {
    const hue = Number(value.getChannelValue('hue'));
    return Number.isFinite(hue) ? hue : fallback;
  }
  return fallback;
}

/** The hue wheel laid flat, in the same colour space the accent is stored in. */
export function hueTrack(): string {
  const stops = Array.from({ length: 13 }, (_, index) =>
    formatOklch(0.7, 0.16, Math.min(index * 30, 359.9))
  );
  return `linear-gradient(to right, ${stops.join(', ')})`;
}
