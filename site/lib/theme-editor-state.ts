/** Normalized custom Design System state, token edits, and Web CSS export. */
import {
  CANONICAL_BY_ALIAS,
  normalizeTokenName,
  normalizeTokenValue,
  THEME_TOKEN_ORDER,
  type ThemeTokenMap,
  type ThemeTokenMode,
  TOKEN_ALIASES,
} from './theme-token-defs.ts';

export const CUSTOM_THEME_STORAGE_KEY = 'heroui-editor-custom-theme';
export const CUSTOM_THEME_QUERY_PARAM = 'custom';

export interface CustomThemeState {
  light: ThemeTokenMap;
  dark: ThemeTokenMap;
  customCss: string;
}

export const EMPTY_CUSTOM_THEME: CustomThemeState = {
  light: {},
  dark: {},
  customCss: '',
};

function syncTokenAliases(map: ThemeTokenMap): void {
  for (const [canonical, alias] of Object.entries(TOKEN_ALIASES)) {
    const canonicalValue = map[canonical];
    const aliasValue = map[alias];
    if (canonicalValue !== undefined) map[alias] = canonicalValue;
    else if (aliasValue !== undefined) map[canonical] = aliasValue;
    else {
      delete map[canonical];
      delete map[alias];
    }
  }
}

function normalizeTokenMap(input: unknown): ThemeTokenMap {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const map: ThemeTokenMap = {};
  for (const [rawName, rawValue] of Object.entries(
    input as Record<string, unknown>
  )) {
    const name = normalizeTokenName(rawName);
    const value = normalizeTokenValue(rawValue);
    if (!name || value === null) continue;
    map[name] = value;
  }
  syncTokenAliases(map);
  return map;
}

/** Removes unsupported imports and dangerous fragment sequences from raw CSS. */
export function sanitizeCustomCss(css: unknown): string {
  if (typeof css !== 'string' || !css.trim()) return '';
  return css
    .replace(/<\/?style[^>]*>/gi, '')
    .replace(
      /@import\s+(?:url\(\s*)?(?:"[^"]*"|'[^']*'|[^;\s]+)\s*\)?\s*;?/gi,
      ''
    )
    .replace(/expression\s*\(/gi, '')
    .replace(/url\s*\(\s*(['"]?)\s*javascript:[^)]*\)/gi, 'url("")')
    .trim();
}

export function normalizeCustomThemeState(input: unknown): CustomThemeState {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return { light: {}, dark: {}, customCss: '' };
  const record = input as Record<string, unknown>;
  return {
    light: normalizeTokenMap(record.light),
    dark: normalizeTokenMap(record.dark),
    customCss: sanitizeCustomCss(record.customCss),
  };
}

export function isEmptyCustomTheme(state: CustomThemeState): boolean {
  return (
    Object.keys(state.light).length === 0 &&
    Object.keys(state.dark).length === 0 &&
    state.customCss.trim().length === 0
  );
}

/** Updates or clears one token, keeping the field-border alias in sync. */
export function withTokenValue(
  state: CustomThemeState,
  mode: ThemeTokenMode,
  token: string,
  rawValue: string
): CustomThemeState {
  const name = normalizeTokenName(token);
  if (!name) return state;
  const modeMap = { ...state[mode] };
  const canonical = CANONICAL_BY_ALIAS[name] ?? name;
  const value = rawValue.trim() === '' ? null : normalizeTokenValue(rawValue);
  if (rawValue.trim() !== '' && value === null) return state;
  const names = new Set([canonical]);
  if (TOKEN_ALIASES[canonical]) names.add(TOKEN_ALIASES[canonical]);
  if (CANONICAL_BY_ALIAS[canonical]) names.add(CANONICAL_BY_ALIAS[canonical]);
  if (value === null) {
    for (const key of names) delete modeMap[key];
  } else {
    for (const key of names) modeMap[key] = value;
  }
  syncTokenAliases(modeMap);
  return { ...state, [mode]: modeMap };
}

export function withoutTokenValue(
  state: CustomThemeState,
  mode: ThemeTokenMode,
  token: string
): CustomThemeState {
  return withTokenValue(state, mode, token, '');
}

function orderedTokenNames(map: ThemeTokenMap): string[] {
  const known: string[] = [];
  const seen = new Set<string>();
  for (const token of THEME_TOKEN_ORDER) {
    if (token in map) {
      known.push(token);
      seen.add(token);
    }
  }
  const extra = Object.keys(map)
    .filter((token) => !seen.has(token))
    .sort();
  return [...known, ...extra];
}

function formatTokenBlock(selectors: string, map: ThemeTokenMap): string {
  const names = orderedTokenNames(map);
  if (names.length === 0) return '';
  const declarations = names
    .map((name) => `  ${name}: ${map[name]};`)
    .join('\n');
  return `${selectors} {\n${declarations}\n}`;
}

const LIGHT_SELECTORS =
  ':root,\n.light,\n.default,\n[data-theme="light"],\n[data-theme="default"]';
const DARK_SELECTORS = '.dark,\n[data-theme="dark"]';

export function exportCustomThemeCss(state: CustomThemeState): string {
  const normalized = normalizeCustomThemeState(state);
  const blocks = [
    formatTokenBlock(LIGHT_SELECTORS, normalized.light),
    formatTokenBlock(DARK_SELECTORS, normalized.dark),
  ].filter(Boolean);
  const parts: string[] = [];
  if (blocks.length > 0)
    parts.push(`/* HeroUI Design System */\n${blocks.join('\n\n')}`);
  if (normalized.customCss) parts.push(normalized.customCss);
  return parts.join('\n\n') + (parts.length > 0 ? '\n' : '');
}

export function syncTokenMapAliases(map: ThemeTokenMap): void {
  syncTokenAliases(map);
}
