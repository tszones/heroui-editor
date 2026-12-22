const FALLBACK_ORIGIN = 'https://heroui-editor.tszones.com';

function siteOrigin() {
  return typeof window === 'undefined'
    ? FALLBACK_ORIGIN
    : window.location.origin;
}

function hasControlCharacters(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/** A path on this site to continue to. Anything else becomes the fallback. */
export function safeNext(
  raw: string | null | undefined,
  fallback = '/purchases'
) {
  if (
    !raw ||
    raw.includes('\\') ||
    hasControlCharacters(raw) ||
    /%(?:2f|5c)/i.test(raw) ||
    !raw.startsWith('/') ||
    raw.startsWith('//')
  )
    return fallback;
  try {
    const origin = siteOrigin();
    const url = new URL(raw, origin);
    const next = url.pathname + url.search + url.hash;
    // Dot segments collapse while parsing, so the result is checked again.
    if (url.origin !== origin || new URL(next, origin).origin !== origin)
      return fallback;
    return next;
  } catch {
    return fallback;
  }
}
