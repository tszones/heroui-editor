import catalog from 'virtual:theme-catalog';
import { useSyncExternalStore } from 'react';
import {
  getCustomThemeServerSnapshot,
  getCustomThemeSnapshot,
  subscribeCustomTheme,
} from '../../lib/theme-editor-store.ts';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
} from '../../lib/theme-store.ts';
import type {
  ThemeTokenMap,
  ThemeTokenMode,
} from '../../lib/theme-token-defs.ts';

export const themeNames = Object.keys(catalog);

/** The values a preset starts from. Unknown imported names use the default. */
export function presetTokens(preset: string, mode: ThemeTokenMode) {
  return (catalog[preset] ?? catalog.default)?.[mode] ?? {};
}

export function useSelectedTheme() {
  return useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
}

export function useCustomTheme() {
  return useSyncExternalStore(
    subscribeCustomTheme,
    getCustomThemeSnapshot,
    getCustomThemeServerSnapshot
  );
}

/** The mode on screen and every value it uses, edits included. */
export function useVisibleTokens(): {
  mode: ThemeTokenMode;
  tokens: ThemeTokenMap;
} {
  const theme = useSelectedTheme();
  const custom = useCustomTheme();
  const mode = theme.resolved;
  return {
    mode,
    tokens: { ...presetTokens(theme.preset, mode), ...custom[mode] },
  };
}
