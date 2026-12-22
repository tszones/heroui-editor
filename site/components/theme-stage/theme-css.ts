import type { ThemeMode } from '../../lib/theme.ts';
import {
  type CustomThemeState,
  exportCustomThemeCss,
} from '../../lib/theme-editor.ts';
import { customThemeShareUrl } from '../../lib/theme-share.ts';
import { presetTokens } from './use-theme.ts';

/** The whole theme as CSS: the preset's values with the edits on top. */
export function themeCss(preset: string, custom: CustomThemeState): string {
  return exportCustomThemeCss({
    light: { ...presetTokens(preset, 'light'), ...custom.light },
    dark: { ...presetTokens(preset, 'dark'), ...custom.dark },
    customCss: custom.customCss,
  });
}

/** A link that opens this theme, in this mode, with these edits. */
export function themeLink(
  theme: { preset: string; mode: ThemeMode },
  custom: CustomThemeState,
  href: string
): string {
  const url = new URL(href);
  url.searchParams.set('design-system', theme.preset);
  url.searchParams.set('scheme', theme.mode);
  return customThemeShareUrl(custom, url.href);
}
