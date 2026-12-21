/** Snapshot resolution: stored selection, query, `?custom=`, and document. */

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
import {
  readCustomRecord,
  readThemeRecord,
  writeCustomRecord,
} from './theme-storage.ts';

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

export function ensureCustom(): CustomThemeState {
  if (customSnapshot) return customSnapshot;
  let next = readCustomRecord();
  let fromQuery: CustomThemeState | null = null;
  try {
    fromQuery = readCustomThemeFromSearch(window.location.search);
  } catch {
    fromQuery = null;
  }
  if (fromQuery) {
    next = fromQuery;
    writeCustomRecord(next);
  }
  customSnapshot = next;
  return customSnapshot;
}

export function replaceCustom(next: CustomThemeState): void {
  customSnapshot = next;
}
