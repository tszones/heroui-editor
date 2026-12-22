import { customEmbed, image, link, video } from './media.ts';
import { divider, equation, lineBreak, type TextMark, text } from './nodes.ts';
import {
  type Attributes,
  isRecord,
  type Line,
  type Part,
} from './quill-lines.ts';
import { textStyle } from './style.ts';
import type { JsonNode, MigrationContext } from './types.ts';

const textMarks: Record<string, TextMark> = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strike: 'strike',
  code: 'code',
};
export const textKeys = new Set([
  ...Object.keys(textMarks),
  'script',
  'link',
  'color',
  'background',
  'font',
  'size',
]);
export const lineKeys = new Set([
  'header',
  'list',
  'indent',
  'align',
  'direction',
  'blockquote',
  'code-block',
]);
// Quill 2 tables, quill-better-table and quill-table-better.
export const tableKeys = new Set([
  'table',
  'row',
  'cell',
  'rowspan',
  'colspan',
  'cell-bg',
  'table-col',
  'table-cell',
  'table-cell-line',
  'table-cell-block',
  'table-th',
  'table-th-block',
  'table-header',
  'table-list',
  'table-list-container',
  'table-temporary',
]);

const sizes: Record<string, string> = {
  small: '0.75em',
  large: '1.5em',
  huge: '2.5em',
};
const fonts: Record<string, string> = {
  'sans-serif': 'var(--font-sans, sans-serif)',
  serif: 'var(--font-serif, serif)',
  monospace: 'var(--font-mono, monospace)',
};

export function reportUnknown(
  attributes: Attributes,
  known: (name: string) => boolean,
  feature: 'block-format' | 'text-format',
  at: string,
  { report }: MigrationContext
) {
  for (const [name, value] of Object.entries(attributes)) {
    if (!known(name)) report.add(`${feature} removed`, { [name]: value }, at);
  }
}

/** Address and alt text of `{ image: 'url' }` and `{ image: { src, alt } }`. */
function media(value: unknown, attributes: Attributes) {
  if (!isRecord(value)) return { url: value, alt: attributes.alt };
  return {
    url: value.src ?? value.url,
    alt: value.alt ?? attributes.alt,
  };
}

function inlineText(part: Part, context: MigrationContext): JsonNode[] {
  const { attributes, at } = part;
  const marks = Object.keys(attributes).flatMap(
    (name) => textMarks[name] ?? []
  );
  if (attributes.script === 'sub') marks.push('subscript');
  if (attributes.script === 'super') marks.push('superscript');
  reportUnknown(
    attributes,
    (name) => textKeys.has(name) || lineKeys.has(name) || tableKeys.has(name),
    'text-format',
    at,
    context
  );
  const { color, background, size, font } = attributes;
  const style = textStyle(
    {
      color,
      background,
      fontSize: sizes[String(size)] ?? (size === 'normal' ? '' : size),
      fontFamily: fonts[String(font)] ?? font,
    },
    at,
    context
  );
  return text(String(part.value), marks, style);
}

function placed(
  node: JsonNode | null,
  { alt: _, ...layout }: Attributes,
  at: string,
  { report }: MigrationContext
) {
  if (node && Object.keys(layout).length)
    report.add('media-layout removed', layout, at);
  return node ? [node] : [];
}

/** `inline` joins the text around it, `blocks` cannot stay inside a line. */
function embed(
  part: Part,
  context: MigrationContext
): { inline?: JsonNode[]; blocks?: JsonNode[] } {
  const { attributes, at } = part;
  const [name, value] = Object.entries(part.value as object)[0] ?? ['', null];
  if (name === 'image') {
    const { url, alt } = media(value, attributes);
    const node = image(url, alt, at, context);
    return { blocks: placed(node, attributes, at, context) };
  }
  if (name === 'video') {
    const node = video(media(value, attributes).url, at, context);
    return { blocks: placed(node, attributes, at, context) };
  }
  if (name === 'divider' || name === 'hr') return { blocks: [divider()] };
  if (name === 'formula' && typeof value === 'string')
    return { inline: value.trim() ? [equation(value, true)] : [] };
  if (name === 'break' || name === 'softbreak')
    return { inline: [lineBreak()] };
  let mention: string | undefined;
  if (name === 'mention' && isRecord(value) && typeof value.value === 'string')
    mention = String(value.denotationChar ?? '@') + value.value;
  const nodes = customEmbed(name, value, at, context, mention);
  if (typeof nodes === 'string')
    return { inline: inlineText({ ...part, value: nodes }, context) };
  const inline = ['text', 'tab', 'link', 'linebreak'];
  return nodes.every(
    (node) => inline.includes(node.type) || node.inline === true
  )
    ? { inline: nodes }
    : { blocks: nodes };
}

/** One line as text runs and the blocks between them. */
export function readParts(line: Line, context: MigrationContext) {
  const runs: ({ inline: JsonNode[] } | { block: JsonNode })[] = [];
  let run: JsonNode[] | null = null;
  let href: unknown;
  let linked: JsonNode[] = [];
  let linkAt = '';
  const push = (nodes: JsonNode[]) => {
    if (!nodes.length) return;
    if (!run) {
      run = [];
      runs.push({ inline: run });
    }
    run.push(...nodes);
  };
  const closeLink = () => {
    if (href !== undefined) push(link(href, linked, linkAt, context));
    href = undefined;
    linked = [];
  };
  for (const part of line.parts) {
    const found =
      typeof part.value === 'string'
        ? { inline: inlineText(part, context) }
        : embed(part, context);
    const next = found.inline ? part.attributes.link : undefined;
    if (next !== href) closeLink();
    if (found.inline && next !== undefined) {
      if (href === undefined) linkAt = part.at;
      href = next;
      linked.push(...found.inline);
    } else if (found.inline) push(found.inline);
    for (const block of found.blocks ?? []) {
      runs.push({ block });
      run = null;
    }
  }
  closeLink();
  return runs;
}
