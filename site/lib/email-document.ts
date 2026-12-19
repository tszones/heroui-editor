import { escapeHtml } from './email-inline.ts';
import { parseEmailBlocks, renderEmailBlocksHtml } from './email-markdown.ts';
import { renderEmailBlocksText } from './email-text.ts';

export { escapeHtml, safeLinkUrl } from './email-inline.ts';

export const emailLimits = {
  subject: 200,
  preheader: 300,
  markdown: 50000,
} as const;

export const emailPreviewVariables = {
  name: 'Mina',
  product: 'HeroUI Editor',
} as const;

export type EmailDocumentInput = {
  subject: string;
  preheader: string;
  markdown: string;
};

export type EmailValidationResult =
  | { ok: true; value: EmailDocumentInput }
  | { ok: false; error: string };

const BODY_STYLE =
  "margin:0;padding:0;background-color:whitesmoke;color:black;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;";
const PAGE_TABLE_STYLE =
  'width:100%;background-color:whitesmoke;border-collapse:collapse;';
const CARD_STYLE =
  'width:100%;max-width:600px;background-color:white;border-collapse:collapse;border-radius:8px;';
const CONTENT_STYLE =
  "padding:32px 28px;color:black;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;";
const PREHEADER_STYLE =
  'display:none;max-height:0;overflow:hidden;mso-hide:all;';
const UNSAFE_PREVIEW_TAG =
  /<(?:script|iframe|object|embed|link|meta|base|form|style)\b[^>]*>[\s\S]*?<\/(?:script|iframe|object|form|style)>|<(?:script|iframe|object|embed|link|meta|base|form|style)\b[^>]*\/?>/gi;
const UNSAFE_PREVIEW_ATTR = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const UNSAFE_PREVIEW_URL =
  /\s(?:href|src)\s*=\s*(?:"\s*(?:javascript|data|vbscript):[^"]*"|'\s*(?:javascript|data|vbscript):[^']*')/gi;

export function applyEmailVariables(
  value: string,
  variables: Readonly<Record<string, string>> = emailPreviewVariables
): string {
  return value.replace(
    /\{\{\s*([A-Za-z][A-Za-z0-9_-]*)\s*\}\}/g,
    (match, key: string) => {
      const replacement = Object.hasOwn(variables, key)
        ? variables[key]
        : undefined;
      return replacement === undefined ? match : replacement;
    }
  );
}

function readField(
  raw: Record<string, unknown>,
  key: 'subject' | 'preheader',
  max: number
): string | null {
  const value = raw[key] === undefined ? '' : raw[key];
  if (typeof value !== 'string' || value.length > max) return null;
  return value;
}

export function validateEmailInput(raw: unknown): EmailValidationResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid email input' };
  }
  const record = raw as Record<string, unknown>;
  const subject = readField(record, 'subject', emailLimits.subject);
  if (subject === null) {
    return { ok: false, error: 'Subject must be at most 200 characters' };
  }
  const preheader = readField(record, 'preheader', emailLimits.preheader);
  if (preheader === null) {
    return { ok: false, error: 'Preheader must be at most 300 characters' };
  }
  const markdown = record.markdown;
  if (typeof markdown !== 'string') {
    return { ok: false, error: 'Invalid email input' };
  }
  if (!markdown.trim()) {
    return { ok: false, error: 'Body is required' };
  }
  if (markdown.length > emailLimits.markdown) {
    return { ok: false, error: 'Body must be at most 50000 characters' };
  }
  return { ok: true, value: { subject, preheader, markdown } };
}

function renderShell(
  subject: string,
  preheader: string,
  bodyHtml: string
): string {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(subject)}</title>`,
    '</head>',
    `<body style="${BODY_STYLE}">`,
    `<div style="${PREHEADER_STYLE}">${escapeHtml(preheader)}</div>`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${PAGE_TABLE_STYLE}">`,
    '<tr>',
    '<td align="center" style="padding:24px 12px;">',
    `<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="${CARD_STYLE}">`,
    '<tr>',
    `<td style="${CONTENT_STYLE}">`,
    bodyHtml,
    '</td>',
    '</tr>',
    '</table>',
    '</td>',
    '</tr>',
    '</table>',
    '</body>',
    '</html>',
  ].join('\n');
}

export function renderEmailDocument(input: EmailDocumentInput): {
  html: string;
  text: string;
} {
  const blocks = parseEmailBlocks(input.markdown);
  const bodyHtml = renderEmailBlocksHtml(blocks);
  const bodyText = renderEmailBlocksText(blocks).trim();
  const html = renderShell(input.subject, input.preheader, bodyHtml);
  const textParts = [
    input.subject.trim(),
    input.preheader.trim(),
    bodyText,
  ].filter(Boolean);
  return { html, text: textParts.join('\n\n') + '\n' };
}

function stripUnsafePreviewMarkup(html: string): string {
  return html
    .replace(UNSAFE_PREVIEW_TAG, '')
    .replace(UNSAFE_PREVIEW_ATTR, '')
    .replace(UNSAFE_PREVIEW_URL, '');
}

/**
 * Body fragment for the on-page preview. The exported document stays a full
 * email. This view drops executable markup so it can render in a shadow root
 * instead of a sandboxed iframe. An opaque sandbox throws an uncaught
 * SecurityError when a document script reads localStorage, and
 * allow-same-origin would give that script the parent origin.
 */
export function emailPreviewFragment(documentHtml: string): string {
  const body = documentHtml.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? '';
  return `<div style="${BODY_STYLE}">${stripUnsafePreviewMarkup(body)}</div>`;
}

export function previewEmailDocument(input: EmailDocumentInput): {
  html: string;
  text: string;
  subject: string;
  preheader: string;
} {
  const subject = applyEmailVariables(input.subject);
  const preheader = applyEmailVariables(input.preheader);
  const markdown = applyEmailVariables(input.markdown);
  return {
    ...renderEmailDocument({ subject, preheader, markdown }),
    subject,
    preheader,
  };
}
