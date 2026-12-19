import {
  CUSTOM_THEME_STORAGE_KEY,
  type CustomThemeState,
  EMPTY_CUSTOM_THEME,
  normalizeCustomThemeState,
  randomThemeTokens,
  readCustomThemeFromSearch,
  type ThemeTokenMap,
  type ThemeTokenMode,
  withoutTokenValue,
  withTokenValue,
} from './theme-editor.ts';

export const CUSTOM_THEME_STYLE_ID = 'heroui-editor-custom-css';

const LISTENER_STORAGE_KEY = CUSTOM_THEME_STORAGE_KEY;
const appliedProperties = new Set<string>();
let snapshot: CustomThemeState | null = null;
let detachStorage: (() => void) | undefined;
const listeners = new Set<() => void>();

function currentResolvedMode(): ThemeTokenMode {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.dataset.themeResolved === 'dark') return 'dark';
  if (root.dataset.themeResolved === 'light') return 'light';
  return root.classList.contains('dark') ? 'dark' : 'light';
}

function readStoredState(): CustomThemeState {
  try {
    const raw = localStorage.getItem(CUSTOM_THEME_STORAGE_KEY);
    if (!raw) return { light: {}, dark: {}, customCss: '' };
    return normalizeCustomThemeState(JSON.parse(raw));
  } catch {
    return { light: {}, dark: {}, customCss: '' };
  }
}

function persistState(state: CustomThemeState): void {
  try {
    if (
      Object.keys(state.light).length === 0 &&
      Object.keys(state.dark).length === 0 &&
      !state.customCss
    ) {
      localStorage.removeItem(CUSTOM_THEME_STORAGE_KEY);
    } else {
      localStorage.setItem(
        CUSTOM_THEME_STORAGE_KEY,
        JSON.stringify({
          light: state.light,
          dark: state.dark,
          customCss: state.customCss,
        })
      );
    }
  } catch {
    // Storage can be unavailable; the active session still keeps overrides.
  }
}

function ensureSnapshot(): CustomThemeState {
  if (snapshot) return snapshot;
  let next = readStoredState();
  let fromQuery: CustomThemeState | null = null;
  try {
    fromQuery = readCustomThemeFromSearch(window.location.search);
  } catch {
    fromQuery = null;
  }
  if (fromQuery) {
    next = fromQuery;
    persistState(next);
  }
  snapshot = next;
  return snapshot;
}

function clearAppliedProperties(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const name of appliedProperties) root.style.removeProperty(name);
  appliedProperties.clear();
}

function removeCustomCssElement(): void {
  if (typeof document === 'undefined') return;
  document.getElementById(CUSTOM_THEME_STYLE_ID)?.remove();
}

function applyCustomCss(css: string): void {
  if (typeof document === 'undefined') return;
  let element = document.getElementById(
    CUSTOM_THEME_STYLE_ID
  ) as HTMLStyleElement | null;
  if (!css) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('style');
    element.id = CUSTOM_THEME_STYLE_ID;
    element.dataset.herouiCustomTheme = '';
    document.head.append(element);
  }
  if (element.textContent !== css) element.textContent = css;
}

/** Applies the active mode's overrides inline on `<html>` plus custom CSS. */
export function applyCustomTheme(resolved?: ThemeTokenMode): void {
  if (typeof document === 'undefined') return;
  const state = ensureSnapshot();
  const mode = resolved ?? currentResolvedMode();
  const root = document.documentElement;
  clearAppliedProperties();
  const values = state[mode];
  for (const [name, value] of Object.entries(values)) {
    if (!/^--[a-zA-Z0-9_-]+$/.test(name)) continue;
    root.style.setProperty(name, value);
    appliedProperties.add(name);
  }
  applyCustomCss(state.customCss);
  const hasOverrides = appliedProperties.size > 0 || state.customCss.length > 0;
  if (hasOverrides) root.dataset.customTheme = 'true';
  else delete root.dataset.customTheme;
}

export function ensureCustomTheme(): CustomThemeState {
  return ensureSnapshot();
}

export function syncCustomTheme(resolved: ThemeTokenMode): void {
  applyCustomTheme(resolved);
}

function notify(): void {
  for (const listener of listeners) listener();
}

function publishState(next: CustomThemeState): void {
  snapshot = next;
  persistState(next);
  applyCustomTheme(currentResolvedMode());
  notify();
}

function attachStorageListener(): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key !== LISTENER_STORAGE_KEY) return;
    snapshot = readStoredState();
    applyCustomTheme(currentResolvedMode());
    notify();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

export function subscribeCustomTheme(listener: () => void): () => void {
  listeners.add(listener);
  if (!detachStorage) detachStorage = attachStorageListener();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && detachStorage) {
      detachStorage();
      detachStorage = undefined;
    }
  };
}

export function getCustomThemeSnapshot(): CustomThemeState {
  return ensureSnapshot();
}

export function getCustomThemeServerSnapshot(): CustomThemeState {
  return EMPTY_CUSTOM_THEME;
}

function sameState(left: CustomThemeState, right: CustomThemeState): boolean {
  return (
    JSON.stringify(left.light) === JSON.stringify(right.light) &&
    JSON.stringify(left.dark) === JSON.stringify(right.dark) &&
    left.customCss === right.customCss
  );
}

export function setCustomTheme(next: CustomThemeState): void {
  const current = ensureSnapshot();
  const normalized = normalizeCustomThemeState(next);
  if (sameState(current, normalized)) return;
  publishState(normalized);
}

export function updateCustomTheme(
  updater: (state: CustomThemeState) => CustomThemeState
): void {
  setCustomTheme(updater(ensureSnapshot()));
}

export function setCustomThemeToken(
  mode: ThemeTokenMode,
  token: string,
  value: string
): void {
  updateCustomTheme((state) => withTokenValue(state, mode, token, value));
}

export function setCustomThemeTokens(
  mode: ThemeTokenMode,
  patch: ThemeTokenMap
): void {
  updateCustomTheme((state) => {
    let next = state;
    for (const [token, value] of Object.entries(patch))
      next = withTokenValue(next, mode, token, value);
    return next;
  });
}

/** Replaces both token sets with a new coordinated theme and keeps custom CSS. */
export function applyRandomCustomTheme(
  random: () => number = Math.random
): CustomThemeState {
  const generated = randomThemeTokens(random);
  const current = ensureSnapshot();
  setCustomTheme({
    light: generated.light,
    dark: generated.dark,
    customCss: current.customCss,
  });
  return getCustomThemeSnapshot();
}

export function clearCustomThemeToken(
  mode: ThemeTokenMode,
  token: string
): void {
  updateCustomTheme((state) => withoutTokenValue(state, mode, token));
}

export function setCustomThemeCss(css: string): void {
  updateCustomTheme((state) => ({ ...state, customCss: css }));
}

export function saveCustomTheme(): void {
  persistState(ensureSnapshot());
}

/** Removes all custom overrides, restores the underlying official theme. */
export function resetCustomTheme(): void {
  snapshot = { light: {}, dark: {}, customCss: '' };
  try {
    localStorage.removeItem(CUSTOM_THEME_STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }
  if (typeof document !== 'undefined') {
    clearAppliedProperties();
    removeCustomCssElement();
    delete document.documentElement.dataset.customTheme;
  }
  notify();
}
