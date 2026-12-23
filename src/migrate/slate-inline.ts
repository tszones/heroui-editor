import { type Piece, type Run, readRuns } from './inline.ts';
import { customEmbed, image, type LinkTarget } from './media.ts';
import { equation, paragraph, type TextMark, text } from './nodes.ts';
import {
  isSlateText,
  type SlateElement,
  type SlateNode,
  type SlateText,
  slateCaption,
  slateKind,
  slateSettings,
} from './slate-nodes.ts';
import { type TextLook, textStyle, themeHighlight } from './style.ts';
import { isRecord, type MigrationContext } from './types.ts';

const textMarks: Record<string, TextMark> = {
  bold: 'bold',
  strong: 'bold',
  italic: 'italic',
  em: 'italic',
  underline: 'underline',
  underlined: 'underline',
  strikethrough: 'strike',
  strike: 'strike',
  code: 'code',
  inlineCode: 'code',
  subscript: 'subscript',
  superscript: 'superscript',
  sub: 'subscript',
  sup: 'superscript',
};
const looks: Record<string, keyof TextLook> = {
  color: 'color',
  fontColor: 'color',
  backgroundColor: 'background',
  'background-color': 'background',
  bgColor: 'background',
  fontSize: 'fontSize',
  'font-size': 'fontSize',
  fontFamily: 'fontFamily',
  'font-family': 'fontFamily',
};

const isSet = (value: unknown) =>
  value !== false &&
  value !== null &&
  value !== '' &&
  !(typeof value === 'object' && Object.keys(value ?? {}).length === 0);

/** Some projects save a link as a mark: `{ text, link: 'https://…' }`. */
function leafLink({ link, url }: SlateText): LinkTarget | undefined {
  const target = typeof link === 'string' ? link : url;
  return typeof target === 'string' && target ? { url: target } : undefined;
}

const isPlain = (value: string) => /^[\w-]+$/.test(value);

function readLeaf(
  leaf: SlateText,
  isCode: boolean,
  at: string,
  context: MigrationContext
) {
  const marks: TextMark[] = isCode ? ['code'] : [];
  const look: TextLook = {};
  for (const [name, value] of Object.entries(leaf)) {
    if (/^(?:text|children|url|link)$/.test(name) || !isSet(value)) continue;
    if (textMarks[name] && value === true) marks.push(textMarks[name]);
    else if (looks[name] && typeof value !== 'object')
      look[looks[name]] = value;
    else if (name === 'highlight' || name === 'mark')
      look.background = themeHighlight(value === true ? undefined : value);
    else if (name === 'marks' && Array.isArray(value)) {
      for (const mark of value) {
        const known = isRecord(mark) && textMarks[String(mark.type)];
        if (known) marks.push(known);
        else context.report.add('text-format removed', { mark }, at);
      }
    }
    // A discussion lives outside the document, so only its place is lost.
    else if (!/^(?:id|key|type|_key)$/.test(name) || !isPlain(String(value)))
      context.report.add('text-format removed', { [name]: value }, at);
  }
  return text(leaf.text, marks, textStyle(look, at, context));
}

export const slateText = (node: SlateNode): string =>
  isSlateText(node) ? node.text : node.children.map(slateText).join('');

/** The address of a link, which some projects keep under `data`. */
export function slateUrl(node: SlateElement): string {
  const data = isRecord(node.data) ? node.data : {};
  const found = [node.url, node.href, node.src, data.url, data.href, data.src];
  return String(found.find((value) => typeof value === 'string') ?? '');
}

/** The words of an inline node that has no text of its own. */
function readableText(node: SlateElement) {
  const data = isRecord(node.data) ? node.data : {};
  const names = ['value', 'label', 'name', 'character', 'date', 'identifier'];
  const found = [...names, 'code', 'key']
    .map((name) => node[name] ?? data[name])
    .find((value) => typeof value === 'string' && value !== '');
  if (!found) return undefined;
  return /mention/i.test(node.type ?? '') ? `@${found}` : String(found);
}

const pictureFields = ['url', 'src', 'href', 'alt', 'caption', 'isUpload'];

/** A picture in a line, with its caption as a paragraph below it. */
function readPicture(
  node: SlateElement,
  at: string,
  context: MigrationContext,
  read: (words: readonly SlateNode[]) => Piece[]
): Piece[] {
  const words = slateCaption(node);
  const caption = words.map(slateText).join('');
  const found = image(slateUrl(node), node.alt ?? caption, at, context);
  const rest = slateSettings(node, pictureFields);
  if (found && Object.keys(rest).length)
    context.report.add('media-layout removed', rest, at);
  // The words of a picture without its file are text like any other.
  const under = caption.trim() ? read(words).flatMap(({ nodes }) => nodes) : [];
  const pieces = found ? [{ nodes: [found], at }] : [];
  return under.length ? [...pieces, { nodes: [paragraph(under)], at }] : pieces;
}

/** Text and inline nodes. A block between them ends the line. */
export function readSlateLine(
  nodes: readonly SlateNode[],
  at: string,
  context: MigrationContext
): Run[] {
  const read = (
    children: readonly SlateNode[],
    path: string,
    isCode = false
  ): Piece[] =>
    children.flatMap((node, index): Piece[] => {
      const place = `${path}.children[${index}]`;
      if (isSlateText(node))
        return [
          {
            nodes: readLeaf(node, isCode, place, context),
            link: leafLink(node),
            at: place,
          },
        ];
      const kind = slateKind(node);
      if (kind === 'link') {
        const { title, target, rel } = node;
        return read(node.children, place, isCode).map((piece) => ({
          ...piece,
          link: { url: slateUrl(node), title, target, rel },
        }));
      }
      if (kind === 'image')
        return readPicture(node, place, context, (words) =>
          read(words, place, isCode)
        );
      if (kind === 'math') {
        const latex = String(
          node.texExpression ?? node.latex ?? slateText(node)
        );
        return latex.trim()
          ? [{ nodes: [equation(latex, true)], at: place }]
          : [];
      }
      if (/^(?:inline[-_]?code|code)$/i.test(node.type ?? ''))
        return read(node.children, place, true);
      return custom(node, place, isCode);
    });
  const custom = (
    node: SlateElement,
    place: string,
    isCode: boolean
  ): Piece[] => {
    const name = String(node.type);
    const inside = slateText(node).trim() !== '';
    const value = slateSettings(node);
    const own = context.options.convertEmbed?.(name, value);
    if (inside && !own) {
      context.report.add('embed changed', { [name]: value }, place);
      return read(node.children, place, isCode);
    }
    const found = own
      ? typeof own === 'string'
        ? own
        : [own]
      : customEmbed(name, value, place, context, readableText(node));
    return [
      { nodes: typeof found === 'string' ? text(found) : found, at: place },
    ];
  };
  return readRuns(read(nodes, at), context);
}
