import { loadDesignSystemCss } from './pro-themes.ts';
import {
  applyTheme,
  configuredDesignSystem,
  DEFAULT_THEME_STATE,
  parseStoredTheme,
  parseThemeQuery,
  readThemeFromDocument,
  selectionFromState,
  THEME_STORAGE_KEY,
  type ThemeSelection,
  type ThemeState,
  themeState,
} from './theme.ts';
import { applyCustomTheme, resetCustomTheme } from './theme-editor-store.ts';

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

function readInitialSelection(): ThemeSelection {
  let stored: ThemeSelection = { preset: 'default', mode: 'system' };
  let hasStored = false;
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    hasStored = raw !== null;
    stored = parseStoredTheme(raw);
  } catch {
    // Storage may be unavailable in private or embedded contexts.
  }
  const query =
    typeof window === 'undefined'
      ? {}
      : parseThemeQuery(window.location.search);
  const configured = configuredDesignSystem();
  return {
    ...stored,
    ...(!hasStored && query.preset === undefined && configured !== 'default'
      ? { preset: configured }
      : {}),
    ...query,
  };
}

function writeStoredSelection(selection: ThemeSelection): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // Theme still applies for this tab when storage is unavailable.
  }
}

function browserSnapshot(): ThemeState {
  if (typeof document === 'undefined') return { ...DEFAULT_THEME_STATE };
  return (
    readThemeFromDocument() ??
    themeState(readInitialSelection(), systemPrefersDark())
  );
}

let snapshot: ThemeState | null = null;
let detachListeners: (() => void) | undefined;
const listeners = new Set<() => void>();

function currentState(): ThemeState {
  snapshot ??= browserSnapshot();
  return snapshot;
}

function publish(next: ThemeState): void {
  if (
    snapshot &&
    snapshot.preset === next.preset &&
    snapshot.mode === next.mode &&
    snapshot.resolved === next.resolved &&
    snapshot.vibrant === next.vibrant
  )
    return;
  snapshot = next;
  for (const listener of listeners) listener();
}

function applyAndPublish(selection: ThemeSelection): void {
  void loadDesignSystemCss(selection.preset).catch(() => undefined);
  if (typeof document !== 'undefined') {
    const next = themeState(selection, systemPrefersDark());
    applyTheme(document.documentElement, next);
    applyCustomTheme(next.resolved);
    publish(next);
    return;
  }
  publish(themeState(selection, false));
}

function syncFromStorage(): void {
  if (typeof document === 'undefined') return;
  applyAndPublish(readInitialSelection());
}

function syncSystemScheme(): void {
  const current = currentState();
  if (current.mode !== 'system' || typeof document === 'undefined') return;
  applyAndPublish(selectionFromState(current));
}

function attachBrowserListeners(): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) syncFromStorage();
  };
  const onMedia = () => syncSystemScheme();
  window.addEventListener('storage', onStorage);
  media.addEventListener('change', onMedia);
  return () => {
    window.removeEventListener('storage', onStorage);
    media.removeEventListener('change', onMedia);
  };
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  if (!detachListeners) detachListeners = attachBrowserListeners();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && detachListeners) {
      detachListeners();
      detachListeners = undefined;
    }
  };
}

export function getThemeSnapshot(): ThemeState {
  return currentState();
}

export function getThemeServerSnapshot(): ThemeState {
  return DEFAULT_THEME_STATE;
}

/** Load the official Pro stylesheet for a theme before the first React render. */
export async function prepareTheme(): Promise<void> {
  if (typeof document === 'undefined') return;
  const state = currentState();
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw !== null && !raw.trimStart().startsWith('{'))
      writeStoredSelection(selectionFromState(state));
  } catch {
    // Storage may be unavailable; the active theme still applies.
  }
  await loadDesignSystemCss(state.preset).catch(() => undefined);
  applyCustomTheme(state.resolved);
}

export function updateTheme(patch: Partial<ThemeSelection>): void {
  const current = currentState();
  const selection: ThemeSelection = {
    preset: patch.preset ?? current.preset,
    mode: patch.mode ?? current.mode,
    ...((patch.vibrant ?? current.vibrant) ? { vibrant: true } : {}),
  };
  const presetChanged =
    patch.preset !== undefined && selection.preset !== current.preset;
  writeStoredSelection(selection);
  // Picking an official preset restores its stylesheet instead of leaving
  // earlier custom token overrides masking the preset the visitor selected.
  if (presetChanged) resetCustomTheme();
  applyAndPublish(selection);
}
