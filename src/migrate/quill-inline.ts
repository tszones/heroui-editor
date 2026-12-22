import { type Piece, readRuns } from './inline.ts';
import { customEmbed, image, video } from './media.ts';
import { divider, equation, lineBreak, type TextMark, text } from './nodes.ts';
import type { Attributes, Line, Part } from './quill-lines.ts';
import { textStyle } from './style.ts';
import { isRecord, type JsonNode, type MigrationContext } from './types.ts';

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

/** An embed as text, or as blocks that end the line around them. */
function embed(part: Part, context: MigrationContext): JsonNode[] {
  const { attributes, at } = part;
  const [name, value] = Object.entries(part.value as object)[0] ?? ['', null];
  if (name === 'image') {
    const { url, alt } = media(value, attributes);
    const node = image(url, alt, at, context);
    return placed(node, attributes, at, context);
  }
  if (name === 'video') {
    const node = video(media(value, attributes).url, at, context);
    return placed(node, attributes, at, context);
  }
  if (name === 'divider' || name === 'hr') return [divider()];
  if (name === 'formula' && typeof value === 'string')
    return value.trim() ? [equation(value, true)] : [];
  if (name === 'break' || name === 'softbreak') return [lineBreak()];
  let mention: string | undefined;
  if (name === 'mention' && isRecord(value) && typeof value.value === 'string')
    mention = String(value.denotationChar ?? '@') + value.value;
  const nodes = customEmbed(name, value, at, context, mention);
  return typeof nodes === 'string'
    ? inlineText({ ...part, value: nodes }, context)
    : nodes;
}

/** One line as text runs and the blocks between them. */
export function readParts(line: Line, context: MigrationContext) {
  const pieces = line.parts.map((part): Piece => {
    const href = part.attributes.link;
    return {
      nodes:
        typeof part.value === 'string'
          ? inlineText(part, context)
          : embed(part, context),
      link: href === undefined ? undefined : { url: href },
      at: part.at,
    };
  });
  return readRuns(pieces, context);
}
