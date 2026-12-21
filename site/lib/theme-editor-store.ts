/**
 * Custom-override facade. Edits go through the theme module so persistence,
 * DOM tokens, and reset stay on one transition path.
 */
import {
  type CustomThemeState,
  randomThemeTokens,
  type ThemeTokenMap,
  type ThemeTokenMode,
  withoutTokenValue,
  withTokenValue,
} from './theme-editor.ts';
import { getCustomThemeSnapshot, setCustomTheme } from './theme-module.ts';

export { CUSTOM_THEME_STYLE_ID } from './theme-dom.ts';
export {
  applyCustomTheme,
  ensureCustomTheme,
  getCustomThemeServerSnapshot,
  getCustomThemeSnapshot,
  resetCustomTheme,
  saveCustomTheme,
  setCustomTheme,
  subscribeCustomTheme,
  syncCustomTheme,
} from './theme-module.ts';

export function updateCustomTheme(
  updater: (state: CustomThemeState) => CustomThemeState
): void {
  setCustomTheme(updater(getCustomThemeSnapshot()));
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

export function clearCustomThemeToken(
  mode: ThemeTokenMode,
  token: string
): void {
  updateCustomTheme((state) => withoutTokenValue(state, mode, token));
}

export function setCustomThemeCss(css: string): void {
  updateCustomTheme((state) => ({ ...state, customCss: css }));
}

/** Replaces both token sets with a coordinated theme and keeps custom CSS. */
export function applyRandomCustomTheme(
  random: () => number = Math.random
): CustomThemeState {
  const generated = randomThemeTokens(random);
  const current = getCustomThemeSnapshot();
  setCustomTheme({
    light: generated.light,
    dark: generated.dark,
    customCss: current.customCss,
  });
  return getCustomThemeSnapshot();
}
