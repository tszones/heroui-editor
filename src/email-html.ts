import { escapeHtml, imageHtml, linkedHtml } from './email-media.ts';
import { textFormatBits } from './reader-inline.tsx';
import {
  type ReaderInput,
  type ReaderNode,
  readReaderDocument,
  stringOf,
} from './reader-json.ts';
import { nodeText } from './reader-text-content.ts';
import { normalizeUrl } from './url-policy.ts';

/**
 * Mail programs drop style sheets. Outlook ignores padding outside table cells
 * and does not hand fonts down into tables. So every rule sits on its element, and
 * boxes are tables with a font of their own.
 *
 * No colors: in dark mode each program recolors what a mail fixes, and gets it
 * wrong in its own way. Lines and text take the color the reader already has.
 */
const font =
  "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5";
const mono = 'Menlo,Consolas,monospace';
const styles = {
  p: 'margin:0 0 12px',
  h1: 'margin:20px 0 10px;font-size:22px;line-height:1.3;font-weight:bold',
  h2: 'margin:18px 0 8px;font-size:19px;line-height:1.3;font-weight:bold',
  h3: 'margin:16px 0 8px;font-size:16px;line-height:1.4;font-weight:bold',
  list: 'margin:0 0 12px;padding:0 0 0 24px',
  item: 'margin:0 0 4px',
  quote: `${font};padding:0 0 0 12px;border-left:2px solid`,
  original: 'margin:0;padding:0 0 0 12px;border-left:2px solid',
  hr: 'margin:20px 0;border:0;border-top:1px solid',
  code: `font-family:${mono};font-size:13px`,
  cell: `${font};padding:6px 10px;border:1px solid;text-align:left;vertical-align:top`,
} as const;

const has = (format: number, name: keyof typeof textFormatBits) =>
  (format & textFormatBits[name]) !== 0;

function textHtml(node: ReaderNode): string {
  const format = typeof node.format === 'number' ? node.format : 0;
  // Mail programs join spaces; every second one has to be a hard one.
  let html = escapeHtml(stringOf(node.text)).replace(/ {2}/g, ' &nbsp;');
  if (has(format, 'code')) html = `<code style="${styles.code}">${html}</code>`;
  if (has(format, 'bold')) html = `<b>${html}</b>`;
  if (has(format, 'italic')) html = `<i>${html}</i>`;
  if (has(format, 'underline')) html = `<u>${html}</u>`;
  if (has(format, 'strikethrough')) html = `<s>${html}</s>`;
  if (has(format, 'subscript')) html = `<sub>${html}</sub>`;
  if (has(format, 'superscript')) html = `<sup>${html}</sup>`;
  if (has(format, 'highlight')) html = `<mark>${html}</mark>`;
  return html;
}

const inside = (node: ReaderNode) =>
  (node.children ?? []).map(nodeHtml).join('');

function plainText(node: ReaderNode): string {
  if (node.type === 'linebreak') return '\n';
  if (node.type === 'tab') return '\t';
  return stringOf(node.text) + (node.children ?? []).map(plainText).join('');
}

const bareHtml = (node: ReaderNode) =>
  escapeHtml(nodeText(node).trim()).replace(/\n/g, '<br>');

const boxHtml = (style: string, html: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px"><tr><td style="${style}">${html}</td></tr></table>`;

function codeHtml(node: ReaderNode): string {
  const code = escapeHtml(plainText(node))
    .replace(/\t/g, '  ')
    .replace(/ {2}/g, ' &nbsp;')
    .replace(/\n/g, '<br>');
  return boxHtml(
    `${styles.code};padding:10px 14px;border:1px solid;line-height:1.5`,
    code
  );
}

function itemHtml(node: ReaderNode, list: ReaderNode): string {
  const nested = node.children?.[0]?.type === 'list';
  // An item that only holds a list would show a second bullet.
  if (nested) return `<li style="list-style-type:none">${inside(node)}</li>`;
  const mark =
    list.listType === 'check'
      ? node.checked === true
        ? '\u2611\ufe0e '
        : '\u2610\ufe0e '
      : '';
  return `<li style="${styles.item}">${mark}${inside(node)}</li>`;
}

function listHtml(node: ReaderNode): string {
  const items = (node.children ?? [])
    .map((item) => itemHtml(item, node))
    .join('');
  const start = Number(node.start);
  if (node.listType === 'number')
    return `<ol${start > 1 ? ` start="${start}"` : ''} style="${styles.list}">${items}</ol>`;
  const bare = node.listType === 'check' ? ';list-style-type:none' : '';
  return `<ul style="${styles.list}${bare}">${items}</ul>`;
}

function tableHtml(node: ReaderNode): string {
  const rows = (node.children ?? []).map((row) => {
    const cells = (row.children ?? []).map((cell) => {
      const tag = Number(cell.headerState) > 0 ? 'th' : 'td';
      const text = (cell.children ?? [])
        .map((child) =>
          child.type === 'paragraph' ? inside(child) : nodeHtml(child)
        )
        .join('<br>');
      return `<${tag} style="${styles.cell}">${text || '&nbsp;'}</${tag}>`;
    });
    return `<tr>${cells.join('')}</tr>`;
  });
  return `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px;border-collapse:collapse">${rows.join('')}</table>`;
}

const renderers: Record<string, (node: ReaderNode) => string> = {
  text: textHtml,
  'code-highlight': textHtml,
  linebreak: () => '<br>',
  tab: () => '&nbsp; ',
  paragraph: (node) => `<p style="${styles.p}">${inside(node) || '&nbsp;'}</p>`,
  heading: (node) => {
    const level = Math.min(3, Math.max(1, Number(stringOf(node.tag)[1]) || 3));
    const tag = `h${level}` as 'h1' | 'h2' | 'h3';
    return `<${tag} style="${styles[tag]}">${inside(node)}</${tag}>`;
  },
  quote: (node) => boxHtml(styles.quote, inside(node)),
  code: codeHtml,
  list: listHtml,
  table: tableHtml,
  image: imageHtml,
  attachment: linkedHtml,
  video: linkedHtml,
  'media-embed': linkedHtml,
  equation: (node) => {
    const code = `<code style="${styles.code}">${escapeHtml(stringOf(node.latex))}</code>`;
    return node.inline === true ? code : `<p style="${styles.p}">${code}</p>`;
  },
  horizontalrule: () => `<hr style="${styles.hr}">`,
  link: (node) => {
    const url = normalizeUrl(stringOf(node.url));
    return url
      ? `<a href="${escapeHtml(url)}">${inside(node)}</a>`
      : inside(node);
  },
};
renderers.autolink = renderers.link;

function nodeHtml(node: ReaderNode): string {
  const render = Object.hasOwn(renderers, node.type)
    ? renderers[node.type]
    : node.children
      ? inside
      : bareHtml;
  return render(node);
}

/** A block without a look of its own, such as a poll, arrives as its text. */
function blockHtml(node: ReaderNode): string {
  const html = nodeHtml(node);
  const isBare = !node.children && !Object.hasOwn(renderers, node.type);
  return html && isBare ? `<p style="${styles.p}">${html}</p>` : html;
}

/** The mail that gets answered. */
export interface EmailQuote {
  /** The line above it, for example "On May 3, Aiko wrote:". */
  intro: string;
  text: string;
  /** Goes out instead of `text`. Mail programs clean it when they show it. */
  html?: string;
}

export interface EmailOptions {
  /** Plain lines below the text. */
  signature?: string;
  quote?: EmailQuote;
}

const lines = (text: string) =>
  escapeHtml(text.trim()).replace(/\r?\n/g, '<br>');

/** The part of a page that can stand inside another mail. */
const bodyOf = (html: string) =>
  html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ??
  html.replace(
    /<(style|title)[\s\S]*?<\/\1>|<\/?(?:html|head|body|meta|!doctype)[^>]*>/gi,
    ''
  );

// The class names tell Gmail and others what to fold away.
const signatureHtml = (signature: string) =>
  `<div class="gmail_signature" style="margin:16px 0 0">${lines(signature)}</div>`;

const quoteHtml = ({ intro, text, html }: EmailQuote) =>
  `<div class="gmail_quote" style="margin:20px 0 0"><div class="gmail_attr" style="margin:0 0 8px">${lines(intro)}</div><blockquote type="cite" class="gmail_quote" style="${styles.original}">${html ? bodyOf(html) : lines(text)}</blockquote></div>`;

/**
 * The body of a mail: put it in `html` of whatever sends it. Works without
 * React and without style sheets, which mail programs drop.
 */
export function renderEmailHtml(
  document: ReaderInput,
  { signature, quote }: EmailOptions = {}
): string {
  const { nodes, direction } = readReaderDocument(document);
  const dir = direction ? ` dir="${direction}"` : '';
  return `<div${dir} style="${font}">${nodes.map(blockHtml).join('')}${
    signature?.trim() ? signatureHtml(signature) : ''
  }${quote ? quoteHtml(quote) : ''}</div>`;
}
