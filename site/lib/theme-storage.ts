/** localStorage adapter for the theme module. Keys stay stable. */

import {
  parseStoredTheme,
  THEME_STORAGE_KEY,
  type ThemeSelection,
} from './theme.ts';
import {
  CUSTOM_THEME_STORAGE_KEY,
  type CustomThemeState,
  normalizeCustomThemeState,
} from './theme-editor-state.ts';

const DEFAULT_SELECTION: ThemeSelection = { preset: 'default', mode: 'system' };

export function readThemeRecord(): {
  raw: string | null;
  hasStored: boolean;
  selection: ThemeSelection;
} {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return {
      raw,
      hasStored: raw !== null,
      selection: parseStoredTheme(raw),
    };
  } catch {
    return {
      raw: null,
      hasStored: false,
      selection: { ...DEFAULT_SELECTION },
    };
  }
}

export function writeThemeRecord(selection: ThemeSelection): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // Theme still applies for this tab when storage is unavailable.
  }
}

export function readCustomRecord(): CustomThemeState {
  try {
    const raw = localStorage.getItem(CUSTOM_THEME_STORAGE_KEY);
    if (!raw) return { light: {}, dark: {}, customCss: '' };
    return normalizeCustomThemeState(JSON.parse(raw));
  } catch {
    return { light: {}, dark: {}, customCss: '' };
  }
}

export function writeCustomRecord(state: CustomThemeState): void {
  try {
    if (
      Object.keys(state.light).length === 0 &&
      Object.keys(state.dark).length === 0 &&
      !state.customCss
    ) {
      localStorage.removeItem(CUSTOM_THEME_STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      CUSTOM_THEME_STORAGE_KEY,
      JSON.stringify({
        light: state.light,
        dark: state.dark,
        customCss: state.customCss,
      })
    );
  } catch {
    // Storage can be unavailable; the active session still keeps overrides.
  }
}

export function removeCustomRecord(): void {
  try {
    localStorage.removeItem(CUSTOM_THEME_STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

export function listenStorage(key: string, onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === key) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
