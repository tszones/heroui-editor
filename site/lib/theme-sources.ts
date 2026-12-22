/** Snapshot resolution: stored selection, query, `?custom=`, and document. */

import { stripLocale } from '../i18n/config.ts';
import {
  configuredDesignSystem,
  DEFAULT_THEME_STATE,
  parseThemeQuery,
  readThemeFromDocument,
  type ThemeSelection,
  type ThemeState,
  themeState,
} from './theme.ts';
import { systemPrefersDark } from './theme-browser.ts';
import type { CustomThemeState } from './theme-editor-state.ts';
import { readCustomThemeFromSearch } from './theme-share.ts';
import { readCustomRecord, readThemeRecord } from './theme-storage.ts';

let selectionSnapshot: ThemeState | null = null;
let customSnapshot: CustomThemeState | null = null;

export function readInitialSelection(): ThemeSelection {
  const stored = readThemeRecord();
  const query =
    typeof window === 'undefined'
      ? {}
      : parseThemeQuery(window.location.search);
  const configured = configuredDesignSystem();
  const configuredPreset =
    !stored.hasStored && query.preset === undefined && configured !== 'default'
      ? { preset: configured }
      : {};
  return { ...stored.selection, ...configuredPreset, ...query };
}

function browserSelection(): ThemeState {
  if (typeof document === 'undefined') return { ...DEFAULT_THEME_STATE };
  return (
    readThemeFromDocument() ??
    themeState(readInitialSelection(), systemPrefersDark())
  );
}

export function currentSelection(): ThemeState {
  selectionSnapshot ??= browserSelection();
  return selectionSnapshot;
}

export function commitSelection(next: ThemeState): boolean {
  const current = selectionSnapshot;
  if (
    current &&
    current.preset === next.preset &&
    current.mode === next.mode &&
    current.resolved === next.resolved &&
    current.vibrant === next.vibrant
  ) {
    return false;
  }
  selectionSnapshot = next;
  return true;
}

/** Share links open the theme editor; other pages ignore the parameter. */
function sharedCustomTheme(): CustomThemeState | null {
  try {
    const { pathname, search } = window.location;
    const path = stripLocale(pathname).path.replace(/\/+$/, '');
    return path === '/themes' ? readCustomThemeFromSearch(search) : null;
  } catch {
    return null;
  }
}

/** A shared theme is a preview. It replaces the saved one on edit or save. */
export function ensureCustom(): CustomThemeState {
  customSnapshot ??= sharedCustomTheme() ?? readCustomRecord();
  return customSnapshot;
}

export function replaceCustom(next: CustomThemeState): void {
  customSnapshot = next;
}
