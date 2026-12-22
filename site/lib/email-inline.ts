const LINK_STYLE = 'color:royalblue;text-decoration:underline;';
const CODE_STYLE =
  'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:0.9em;background-color:whitesmoke;padding:2px 5px;border:1px solid gainsboro;border-radius:4px;';
const IMAGE_STYLE =
  'display:block;max-width:100%;height:auto;border:0;border-radius:6px;';

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);
}

const LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hasControlOrSpace(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code <= 0x20 || code === 0x7f || /\s/.test(char)) return true;
  }
  return false;
}

export function safeLinkUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value || hasControlOrSpace(value)) return null;
  try {
    const parsed = new URL(value);
    if (!LINK_PROTOCOLS.has(parsed.protocol)) return null;
    if (parsed.protocol === 'mailto:') {
      return parsed.pathname.trim() ? value : null;
    }
    return parsed.hostname ? value : null;
  } catch {
    return null;
  }
}

export function safeImageUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value || hasControlOrSpace(value)) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.hostname ? value : null;
  } catch {
    return null;
  }
}

export type LinkMatch = { label: string; url: string; end: number };
export type CodeMatch = { content: string; end: number };
export type AutoLink = { label: string; href: string; end: number };
export type EmphasisMatch = { delim: string; content: string; end: number };
type InlineOptions = { allowLinks?: boolean; depth?: number };

const EMPHASIS_DELIMS = ['***', '___', '**', '__', '*', '_'];

export function readLink(text: string, start: number): LinkMatch | null {
  if (text[start] !== '[') return null;
  const labelEnd = text.indexOf(']', start + 1);
  if (labelEnd === -1 || text[labelEnd + 1] !== '(') return null;
  let depth = 1;
  let index = labelEnd + 2;
  while (index < text.length && depth > 0) {
    if (text[index] === '(') depth += 1;
    else if (text[index] === ')') depth -= 1;
    index += 1;
  }
  if (depth !== 0) return null;
  return {
    label: text.slice(start + 1, labelEnd),
    url: text.slice(labelEnd + 2, index - 1),
    end: index,
  };
}

export function readCode(text: string, start: number): CodeMatch | null {
  const close = text.indexOf('`', start + 1);
  if (close === -1) return null;
  return { content: text.slice(start + 1, close), end: close + 1 };
}

export function readAutoLink(text: string, start: number): AutoLink | null {
  const close = text.indexOf('>', start + 1);
  if (close === -1) return null;
  const inner = text.slice(start + 1, close).trim();
  if (!inner || /\s/.test(inner)) return null;
  if (EMAIL_PATTERN.test(inner)) {
    return { label: inner, href: 'mailto:' + inner, end: close + 1 };
  }
  const href = safeLinkUrl(inner);
  return href ? { label: inner, href, end: close + 1 } : null;
}

export function readEmphasis(
  text: string,
  start: number
): EmphasisMatch | null {
  for (const delim of EMPHASIS_DELIMS) {
    if (!text.startsWith(delim, start)) continue;
    if (delim[0] === '_' && /[A-Za-z0-9]/.test(text[start - 1] ?? '')) {
      continue;
    }
    const close = text.indexOf(delim, start + delim.length);
    if (close === -1) continue;
    const content = text.slice(start + delim.length, close);
    if (!content.trim()) continue;
    if (
      delim[0] === '_' &&
      /[A-Za-z0-9]/.test(text[close + delim.length] ?? '')
    ) {
      continue;
    }
    return { delim, content, end: close + delim.length };
  }
  return null;
}

function wrapEmphasis(delim: string, content: string, depth: number): string {
  const html = renderInlineHtml(content, { depth: depth + 1 });
  if (delim.length === 3) {
    return `<strong style="font-weight:bold;"><em style="font-style:italic;">${html}</em></strong>`;
  }
  if (delim.length === 2) {
    return `<strong style="font-weight:bold;">${html}</strong>`;
  }
  return `<em style="font-style:italic;">${html}</em>`;
}

function renderLinkHtml(link: LinkMatch): string {
  const label = renderInlineHtml(link.label, { allowLinks: false });
  const href = safeLinkUrl(link.url);
  if (!href) return label;
  return `<a href="${escapeHtml(href)}" style="${LINK_STYLE}">${label}</a>`;
}

function renderImageHtml(link: LinkMatch): string {
  const src = safeImageUrl(link.url);
  if (!src) return escapeHtml(link.label);
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(link.label)}" style="${IMAGE_STYLE}">`;
}

function renderAutoLinkHtml(auto: AutoLink): string {
  return `<a href="${escapeHtml(auto.href)}" style="${LINK_STYLE}">${escapeHtml(auto.label)}</a>`;
}

function readInlineHtmlToken(
  text: string,
  index: number,
  allowLinks: boolean,
  depth: number
): { html: string; next: number } | null {
  const char = text[index];
  if (char === '`') {
    const code = readCode(text, index);
    if (code) {
      return {
        html: `<code style="${CODE_STYLE}">${escapeHtml(code.content)}</code>`,
        next: code.end,
      };
    }
  }
  if (char === '!' && text[index + 1] === '[') {
    const image = readLink(text, index + 1);
    if (image) return { html: renderImageHtml(image), next: image.end };
  }
  if (char === '[' && allowLinks) {
    const link = readLink(text, index);
    if (link) return { html: renderLinkHtml(link), next: link.end };
  }
  if (char === '<' && allowLinks) {
    const auto = readAutoLink(text, index);
    if (auto) return { html: renderAutoLinkHtml(auto), next: auto.end };
  }
  if (depth < 8 && (char === '*' || char === '_')) {
    const emphasis = readEmphasis(text, index);
    if (emphasis) {
      return {
        html: wrapEmphasis(emphasis.delim, emphasis.content, depth),
        next: emphasis.end,
      };
    }
  }
  if (char === '\n') return { html: '<br>', next: index + 1 };
  return null;
}

export function renderInlineHtml(
  text: string,
  options: InlineOptions = {}
): string {
  const allowLinks = options.allowLinks !== false;
  const depth = options.depth ?? 0;
  const out: string[] = [];
  let index = 0;
  while (index < text.length) {
    const char = text[index];
    if (
      char === '\\' &&
      index + 1 < text.length &&
      /[\\`*_{}[\]()#+\-.!>]/.test(text[index + 1])
    ) {
      out.push(escapeHtml(text[index + 1]));
      index += 2;
      continue;
    }
    const token = readInlineHtmlToken(text, index, allowLinks, depth);
    if (token) {
      out.push(token.html);
      index = token.next;
      continue;
    }
    out.push(escapeHtml(char));
    index += 1;
  }
  return out.join('');
}
