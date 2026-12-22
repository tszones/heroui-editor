/**
 * Theme module. Callers import a theme, select a preset, or switch mode.
 * Priority, reset, and application stay here. DOM, storage, and the Pro CSS
 * loader are internal adapters.
 */
import { isAccountPath } from './account-routes.ts';
import { loadDesignSystemCss } from './pro-themes.ts';
import {
  DEFAULT_THEME_STATE,
  selectionFromState,
  type ThemeSelection,
  type ThemeState,
  themeState,
} from './theme.ts';
import {
  createListenerSet,
  listenForCustomChanges,
  listenForSelectionChanges,
  systemPrefersDark,
} from './theme-browser.ts';
import {
  applyCustomOverrides,
  applySelection,
  clearCustomOverrides,
  currentResolvedMode,
} from './theme-dom.ts';
import {
  type CustomThemeState,
  EMPTY_CUSTOM_THEME,
  normalizeCustomThemeState,
} from './theme-editor-state.ts';
import {
  commitSelection,
  currentSelection,
  ensureCustom,
  readInitialSelection,
  replaceCustom,
} from './theme-sources.ts';
import {
  readCustomRecord,
  readThemeRecord,
  removeCustomRecord,
  writeCustomRecord,
  writeThemeRecord,
} from './theme-storage.ts';

const selectionListeners = createListenerSet(() =>
  listenForSelectionChanges(syncSelectionFromStorage, syncSystemScheme)
);
const customListeners = createListenerSet(() =>
  listenForCustomChanges(syncCustomFromStorage)
);

/** What the current page shows. Account pages keep the official theme. */
function visibleCustom(): CustomThemeState {
  const pathname =
    typeof window === 'undefined' ? '/' : (window.location?.pathname ?? '/');
  return isAccountPath(pathname) ? EMPTY_CUSTOM_THEME : ensureCustom();
}

function publishSelection(next: ThemeState): void {
  if (!commitSelection(next)) return;
  selectionListeners.notify();
}

function applyActiveSelection(selection: ThemeSelection): void {
  void loadDesignSystemCss(selection.preset).catch(() => undefined);
  if (typeof document === 'undefined') {
    publishSelection(themeState(selection, false));
    return;
  }
  const next = themeState(selection, systemPrefersDark());
  applySelection(next);
  applyCustomOverrides(visibleCustom(), next.resolved);
  publishSelection(next);
}

function syncSelectionFromStorage(): void {
  if (typeof document === 'undefined') return;
  applyActiveSelection(readInitialSelection());
}

function syncCustomFromStorage(): void {
  replaceCustom(readCustomRecord());
  applyCustomTheme(currentResolvedMode());
  customListeners.notify();
}

function syncSystemScheme(): void {
  const current = currentSelection();
  if (current.mode !== 'system' || typeof document === 'undefined') return;
  applyActiveSelection(selectionFromState(current));
}

export function subscribeTheme(listener: () => void): () => void {
  return selectionListeners.subscribe(listener);
}

export function subscribeCustomTheme(listener: () => void): () => void {
  return customListeners.subscribe(listener);
}

export function getThemeSnapshot(): ThemeState {
  return currentSelection();
}

export function getThemeServerSnapshot(): ThemeState {
  return DEFAULT_THEME_STATE;
}

export function getCustomThemeSnapshot(): CustomThemeState {
  return ensureCustom();
}

export function getCustomThemeServerSnapshot(): CustomThemeState {
  return EMPTY_CUSTOM_THEME;
}

export function ensureCustomTheme(): CustomThemeState {
  return ensureCustom();
}

export function applyCustomTheme(resolved?: 'light' | 'dark'): void {
  applyCustomOverrides(visibleCustom(), resolved ?? currentResolvedMode());
}

export function syncCustomTheme(resolved: 'light' | 'dark'): void {
  applyCustomTheme(resolved);
}

export function saveCustomTheme(): void {
  writeCustomRecord(ensureCustom());
}

/** Removes custom overrides and restores the underlying official theme. */
export function resetCustomTheme(): void {
  replaceCustom({ light: {}, dark: {}, customCss: '' });
  removeCustomRecord();
  clearCustomOverrides();
  customListeners.notify();
}

export function updateTheme(patch: Partial<ThemeSelection>): void {
  const current = currentSelection();
  const selection: ThemeSelection = {
    preset: patch.preset ?? current.preset,
    mode: patch.mode ?? current.mode,
    ...((patch.vibrant ?? current.vibrant) ? { vibrant: true } : {}),
  };
  const presetChanged =
    patch.preset !== undefined && selection.preset !== current.preset;
  writeThemeRecord(selection);
  // An official preset replaces stale overrides that would mask it.
  if (presetChanged) resetCustomTheme();
  applyActiveSelection(selection);
}

export function selectPreset(preset: ThemeSelection['preset']): void {
  updateTheme({ preset });
}

export function switchMode(mode: ThemeSelection['mode']): void {
  updateTheme({ mode });
}

/**
 * Imports a design system and its overrides as one transition.
 * A preset change clears stale overrides before the imported state is stored.
 */
export function importTheme(input: {
  preset?: string;
  state: CustomThemeState;
}): void {
  if (input.preset !== undefined) updateTheme({ preset: input.preset });
  setCustomTheme(input.state);
}

function sameCustom(left: CustomThemeState, right: CustomThemeState): boolean {
  return (
    JSON.stringify(left.light) === JSON.stringify(right.light) &&
    JSON.stringify(left.dark) === JSON.stringify(right.dark) &&
    left.customCss === right.customCss
  );
}

export function setCustomTheme(next: CustomThemeState): void {
  const normalized = normalizeCustomThemeState(next);
  if (sameCustom(ensureCustom(), normalized)) return;
  replaceCustom(normalized);
  writeCustomRecord(normalized);
  applyCustomTheme(currentResolvedMode());
  customListeners.notify();
}

/** Load the official Pro stylesheet before the first React render. */
export async function prepareTheme(): Promise<void> {
  if (typeof document === 'undefined') return;
  const state = currentSelection();
  const raw = readThemeRecord().raw;
  if (raw !== null && !raw.trimStart().startsWith('{'))
    writeThemeRecord(selectionFromState(state));
  await loadDesignSystemCss(state.preset).catch(() => undefined);
  applyCustomTheme(state.resolved);
}
