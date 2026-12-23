/** Which links may be stored or shown. No Lexical import: the reader uses it on servers. */
const ALLOWED_SCHEMES = new Set(['http', 'https', 'mailto', 'tel', 'sms']);
// C0 controls and DEL, including the tabs/newlines browsers ignore in schemes.
function hasUnsafeChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/** Act only on a single, explicit web URL. Other schemes stay plain text. */
export function isWebUrl(text: string): boolean {
  if (!/^https?:\/\/[^\s\\]+$/i.test(text)) return false;
  try {
    const url = new URL(text);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

/**
 * Resolves user-typed link input to an allowed destination. Relative paths
 * (starting with `/`, `./`, `../`, `?` or `#`) and http(s), mailto, tel and sms
 * are allowed;
 * empty, control-obfuscated or other schemes return an empty string.
 */
export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || hasUnsafeChars(trimmed)) return '';
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed);
  if (scheme) {
    if (!ALLOWED_SCHEMES.has(scheme[1].toLowerCase())) return '';
    return trimmed.slice(scheme[0].length).length > 0 ? trimmed : '';
  }
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return '';
  if (/^(?:[/#?]|\.{1,2}\/)/.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
