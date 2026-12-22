/** DOM adapter: `data-theme`, color-mode class, inline tokens, custom CSS. */

import { applyTheme, type ThemeState } from './theme.ts';
import type { CustomThemeState } from './theme-editor-state.ts';
import type { ThemeTokenMode } from './theme-token-defs.ts';

export const CUSTOM_THEME_STYLE_ID = 'heroui-editor-custom-css';

const appliedProperties = new Set<string>();

export function currentResolvedMode(): ThemeTokenMode {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.dataset.themeResolved === 'dark') return 'dark';
  if (root.dataset.themeResolved === 'light') return 'light';
  return root.classList.contains('dark') ? 'dark' : 'light';
}

export function applySelection(state: ThemeState): void {
  if (typeof document === 'undefined') return;
  applyTheme(document.documentElement, state);
}

function clearAppliedProperties(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const name of appliedProperties) root.style.removeProperty(name);
  appliedProperties.clear();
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

/** Inline tokens for one resolved mode, plus the custom CSS block. */
export function applyCustomOverrides(
  state: CustomThemeState,
  resolved: ThemeTokenMode
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  clearAppliedProperties();
  for (const [name, value] of Object.entries(state[resolved])) {
    if (!/^--[a-zA-Z0-9_-]+$/.test(name)) continue;
    root.style.setProperty(name, value);
    appliedProperties.add(name);
  }
  applyCustomCss(state.customCss);
  const hasOverrides = appliedProperties.size > 0 || state.customCss.length > 0;
  if (hasOverrides) root.dataset.customTheme = 'true';
  else delete root.dataset.customTheme;
}

export function clearCustomOverrides(): void {
  if (typeof document === 'undefined') return;
  clearAppliedProperties();
  document.getElementById(CUSTOM_THEME_STYLE_ID)?.remove();
  delete document.documentElement.dataset.customTheme;
}
