import type { Piece } from './inline.ts';
import { customEmbed, image, type LinkTarget, video } from './media.ts';
import { equation, lineBreak, type TextMark, text } from './nodes.ts';
import { textStyle, themeHighlight } from './style.ts';
import { isRecord, type JsonNode, type MigrationContext } from './types.ts';

export interface ProseMirrorMark {
  type: string;
  attrs?: Record<string, unknown> | null;
}

/** A node of a Tiptap, ProseMirror or Remirror document. */
export interface ProseMirrorNode {
  type: string;
  attrs?: Record<string, unknown> | null;
  content?: readonly ProseMirrorNode[];
  marks?: readonly ProseMirrorMark[];
  text?: string;
}

/** Names in the older ProseMirror schemas, and what Tiptap calls them. */
const aliases: Record<string, string> = {
  block_math: 'blockMath',
  block_quote: 'blockquote',
  bullet_list: 'bulletList',
  code_block: 'codeBlock',
  hard_break: 'hardBreak',
  horizontal_rule: 'horizontalRule',
  inline_math: 'inlineMath',
  list_item: 'listItem',
  math_block: 'mathBlock',
  math_inline: 'mathInline',
  ordered_list: 'orderedList',
  table_cell: 'tableCell',
  table_header: 'tableHeader',
  table_header_cell: 'tableHeaderCell',
  table_row: 'tableRow',
  task_item: 'taskItem',
  task_list: 'taskList',
  text_color: 'textColor',
  text_style: 'textStyle',
  todo_item: 'todoItem',
  todo_list: 'todoList',
};

/** `bullet_list` and `bulletList` are the same node in different schemas. */
export const typeName = ({ type }: { type: string }) => aliases[type] ?? type;

export const attributesOf = (node: { attrs?: unknown }) =>
  isRecord(node.attrs) ? node.attrs : {};

/** Attributes that say something about the look. Ids and empty ones do not. */
export function reportAttributes(
  node: ProseMirrorNode | ProseMirrorMark,
  known: readonly string[],
  reason:
    | 'block-format removed'
    | 'media-layout removed'
    | 'text-format removed',
  at: string,
  { report }: MigrationContext
) {
  const rest = Object.entries(attributesOf(node)).filter(
    ([name, value]) =>
      value !== null &&
      value !== undefined &&
      value !== '' &&
      value !== false &&
      !known.includes(name) &&
      !/^(?:data-)?(?:id|uid|uuid|key|blockId|nodeId|toc-id)$/.test(name)
  );
  if (rest.length) report.add(reason, Object.fromEntries(rest), at);
}

const textMarks: Record<string, TextMark> = {
  bold: 'bold',
  strong: 'bold',
  italic: 'italic',
  em: 'italic',
  underline: 'underline',
  strike: 'strike',
  strikethrough: 'strike',
  code: 'code',
  subscript: 'subscript',
  superscript: 'superscript',
};

/** Names of the marks and the text of a mention, an emoji or a formula. */
function readMarks(
  marks: readonly ProseMirrorMark[],
  at: string,
  context: MigrationContext
) {
  const formats: TextMark[] = [];
  let link: LinkTarget | undefined;
  let look: Record<string, unknown> = {};
  for (const mark of marks) {
    const attrs = attributesOf(mark);
    const name = typeName(mark);
    if (textMarks[name]) formats.push(textMarks[name]);
    else if (name === 'link') {
      const { href, title, target, rel } = attrs;
      if (href) link = { url: href, title, target, rel };
      const known = ['href', 'title', 'target', 'rel', 'class'];
      reportAttributes(mark, known, 'text-format removed', at, context);
    } else if (name === 'textStyle' || name === 'textColor') {
      look = { ...look, ...attrs, background: attrs.backgroundColor };
      const known = ['color', 'backgroundColor', 'fontFamily', 'fontSize'];
      reportAttributes(mark, known, 'text-format removed', at, context);
    } else if (name === 'highlight') {
      const background = themeHighlight(attrs.color);
      if (attrs.color && background !== attrs.color)
        context.report.add('color changed', attrs.color, at);
      look = { ...look, background };
    } else
      context.report.add(
        'text-format removed',
        mark.attrs ? { type: mark.type, attrs } : { type: mark.type },
        at
      );
  }
  return { formats, link, style: textStyle(look, at, context) };
}

/** The words to show for an inline node that the editor does not have. */
function readableText(
  name: string,
  attrs: Record<string, unknown>
): string | undefined {
  const label = [attrs.label, attrs.name, attrs.text].find(
    (value): value is string => typeof value === 'string' && value !== ''
  );
  if (name === 'mention') {
    const words = label ?? attrs.id;
    return words ? `${attrs.mentionSuggestionChar ?? '@'}${words}` : undefined;
  }
  if (name === 'emoji')
    return typeof attrs.emoji === 'string'
      ? attrs.emoji
      : label && `:${label}:`;
  if (name === 'hashtag') return label && `#${label}`;
  return undefined;
}

const plainText = (node: ProseMirrorNode): string =>
  (node.text ?? '') + (node.content ?? []).map(plainText).join('');

export const latexOf = (node: ProseMirrorNode) => {
  const { latex, value, formula, content } = attributesOf(node);
  const source = [latex, value, formula, content].find(
    (entry) => typeof entry === 'string'
  );
  return String(source ?? plainText(node));
};

/** An image, a player or any other node without text of its own. */
export function readMedia(
  node: ProseMirrorNode,
  at: string,
  context: MigrationContext
): JsonNode | null | undefined {
  const name = typeName(node);
  const attrs = attributesOf(node);
  const picture = /^(?:image|imageBlock|imageResize)$/.test(name);
  // On an image, `href` is where a click goes.
  const address = attrs.src ?? attrs.url ?? (picture ? undefined : attrs.href);
  if (typeof address !== 'string') return undefined;
  let found: JsonNode | null;
  if (picture) found = image(address, attrs.alt ?? attrs.title, at, context);
  else if (/^(?:youtube|video|iframe|embed|tweet|twitter|figma)$/.test(name))
    found = video(address, at, context);
  else return undefined;
  const known = ['src', 'url', 'alt', 'title', 'start', 'provider'];
  if (!picture) known.push('href');
  if (found) reportAttributes(node, known, 'media-layout removed', at, context);
  return found;
}

/** One inline node, with its formats already applied. */
export function readInline(
  node: ProseMirrorNode,
  at: string,
  context: MigrationContext
): Piece {
  const { formats, link, style } = readMarks(node.marks ?? [], at, context);
  const name = typeName(node);
  const attrs = attributesOf(node);
  const words = (value: string) => ({
    nodes: text(value, formats, style),
    link,
    at,
  });
  if (node.type === 'text') return words(node.text ?? '');
  if (name === 'hardBreak') return { nodes: [lineBreak()], link, at };
  if (/^(?:mathInline|inlineMath|math|mathematics)$/.test(name)) {
    const latex = latexOf(node);
    return { nodes: latex.trim() ? [equation(latex, true)] : [], link, at };
  }
  const media = readMedia(node, at, context);
  if (media !== undefined) return { nodes: media ? [media] : [], at };
  const found = customEmbed(
    node.type,
    node.content?.length ? { attrs, content: node.content } : attrs,
    at,
    context,
    readableText(name, attrs) ?? (plainText(node) || undefined)
  );
  return typeof found === 'string' ? words(found) : { nodes: found, link, at };
}
