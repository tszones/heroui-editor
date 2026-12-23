import type { ReactNode } from 'react';
import { themeCss } from '../theme-stage/theme-css.ts';
import { useCustomTheme } from '../theme-stage/use-theme.ts';

/** On its own, because it brings the values of every theme. */
export default function ThemeCode({
  preset,
  children,
}: {
  preset: string;
  children: (css: string) => ReactNode;
}) {
  return children(themeCss(preset, useCustomTheme()));
}
