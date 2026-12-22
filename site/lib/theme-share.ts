/** Share-link encoding for custom Design System states. */
import {
  CUSTOM_THEME_QUERY_PARAM,
  type CustomThemeState,
  normalizeCustomThemeState,
} from './theme-editor-state.ts';

/**
 * A link comes from someone else, so nothing in it may load a file from
 * another host. Escapes are refused too: they can spell the same functions.
 */
const EXTERNAL_REFERENCE =
  /\\|@import|(?:image-set|src)\s*\(|url\s*\((?!\s*["']?(?:data:|#))/i;

function withoutExternalFiles(state: CustomThemeState): CustomThemeState {
  const local = (tokens: CustomThemeState['light']) =>
    Object.fromEntries(
      Object.entries(tokens).filter(
        ([, value]) => !EXTERNAL_REFERENCE.test(value)
      )
    );
  return {
    light: local(state.light),
    dark: local(state.dark),
    customCss: EXTERNAL_REFERENCE.test(state.customCss) ? '' : state.customCss,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array | null {
  try {
    const padded = value.replaceAll('-', '+').replaceAll('_', '/');
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

export function encodeCustomTheme(state: CustomThemeState): string {
  const normalized = normalizeCustomThemeState(state);
  const json = JSON.stringify({
    v: 1,
    light: normalized.light,
    dark: normalized.dark,
    customCss: normalized.customCss,
  });
  return bytesToBase64Url(new TextEncoder().encode(json));
}

export function decodeCustomTheme(encoded: string): CustomThemeState | null {
  if (!encoded) return null;
  const bytes = base64UrlToBytes(encoded);
  if (!bytes) return null;
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return null;
    const record = parsed as Record<string, unknown>;
    if (!('light' in record || 'dark' in record || 'customCss' in record))
      return null;
    return withoutExternalFiles(normalizeCustomThemeState(record));
  } catch {
    return null;
  }
}

export function customThemeShareUrl(
  state: CustomThemeState,
  href: string
): string {
  const url = new URL(href);
  url.searchParams.set(CUSTOM_THEME_QUERY_PARAM, encodeCustomTheme(state));
  return url.toString();
}

export function readCustomThemeFromSearch(
  search: string
): CustomThemeState | null {
  const params = new URLSearchParams(search);
  const encoded = params.get(CUSTOM_THEME_QUERY_PARAM);
  return encoded ? decodeCustomTheme(encoded) : null;
}
