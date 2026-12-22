import type { ThemeMode } from '../../lib/theme.ts';
import { revealTheme } from '../../lib/theme-reveal.ts';
import { getThemeSnapshot } from '../../lib/theme-store.ts';

interface PressPoint {
  x: number;
  y: number;
  target: Element;
}

function pagePoint({ x, y, target }: PressPoint) {
  const box = target.getBoundingClientRect();
  return { x: box.left + x, y: box.top + y };
}

export function chooseTheme(preset: string, event: PressPoint) {
  const { mode } = getThemeSnapshot();
  return revealTheme({ preset, mode }, pagePoint(event));
}

export function chooseMode(mode: ThemeMode, event: PressPoint) {
  const { preset } = getThemeSnapshot();
  return revealTheme({ preset, mode }, pagePoint(event));
}
