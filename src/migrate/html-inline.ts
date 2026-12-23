import { type HtmlToken, readStyle, readTokens } from './html-parse.ts';
import { type Piece, type Run, readRuns } from './inline.ts';
import { image, type LinkTarget } from './media.ts';
import { lineBreak, type TextMark, text } from './nodes.ts';
import { type TextLook, textStyle, themeHighlight } from './style.ts';
import type { MigrationContext } from './types.ts';

const textMarks: Record<string, TextMark> = {
  b: 'bold',
  strong: 'bold',
  i: 'italic',
  em: 'italic',
  u: 'underline',
  ins: 'underline',
  s: 'strike',
  del: 'strike',
  strike: 'strike',
  code: 'code',
  sub: 'subscript',
  sup: 'superscript',
};
const single = new Set(['br', 'hr', 'img', 'input', 'wbr']);
const hidden = new Set(['script', 'style', 'template']);
/** Tags that start a new line in the old page. */
const lines = /^(?:p|div|li|ul|ol|h[1-6]|blockquote|pre|section|tr)$/;
const knownStyles = /^(?:color|background(?:-color)?|font-(?:family|size))$/;

interface Open {
  tag: string;
  marks: TextMark[];
  look: TextLook;
  link?: LinkTarget;
}
type OpenTag = Extract<HtmlToken, { kind: 'open' }>;

/** What one tag adds to the text inside it. */
function enter(
  token: OpenTag,
  outer: Open,
  at: string,
  { report }: MigrationContext
): Open {
  const { tag, attrs, raw } = token;
  const {
    href,
    title,
    target,
    rel,
    style,
    color,
    class: name,
    ...rest
  } = attrs;
  const mark = textMarks[tag];
  const css = readStyle(style);
  const look: TextLook = { ...outer.look };
  if (tag === 'mark') look.background = themeHighlight(undefined);
  const background = css['background-color'] ?? css.background;
  if (background) look.background = background;
  if (css.color ?? color) look.color = css.color ?? color;
  if (css['font-family']) look.fontFamily = css['font-family'];
  if (css['font-size']) look.fontSize = css['font-size'];
  const known = mark || /^(?:a|mark|span|font)$/.test(tag) || lines.test(tag);
  const isPlain =
    Object.keys(css).every((key) => knownStyles.test(key)) &&
    Object.keys(rest).length === 0 &&
    (!name || /^(?:cdx-[\w-]+|inline-code)$/.test(name));
  if (!known || !isPlain) report.add('text-format removed', raw, at);
  return {
    tag,
    marks: mark ? [...outer.marks, mark] : outer.marks,
    look,
    link: tag === 'a' && href ? { url: href, title, target, rel } : outer.link,
  };
}

/**
 * A browser writes `&nbsp;` for a space at the end of a word that is being
 * typed. Only the ones that keep a number or a mark together stay.
 */
export const spaces = (value: string) =>
  value.replace(/(?<![\d«])\u00a0(?![:;!?%»])/g, ' ');

/** Text with inline HTML, as Editor.js and Slate exports save it. */
export function readHtml(
  html: string,
  at: string,
  context: MigrationContext
): Run[] {
  const pieces: Piece[] = [];
  const stack: Open[] = [{ tag: '', marks: [], look: {} }];
  const top = () => stack[stack.length - 1];
  let isNewLine = false;
  let skipping = '';
  const add = (nodes: Piece['nodes']) => {
    if (isNewLine && pieces.length) pieces.push({ nodes: [lineBreak()], at });
    isNewLine = false;
    pieces.push({ nodes, link: top().link, at });
  };
  for (const token of readTokens(html)) {
    if (skipping) {
      if (token.kind === 'close' && token.tag === skipping) skipping = '';
      continue;
    }
    if (token.kind === 'text') {
      const { marks, look } = top();
      const value = spaces(token.text);
      if (value.trim() || !isNewLine)
        add(text(value, marks, textStyle(look, at, context)));
    } else if (lines.test(token.tag)) {
      isNewLine = true;
      if (token.kind === 'open') stack.push(enter(token, top(), at, context));
      else close(stack, token.tag);
    } else if (token.kind === 'close') close(stack, token.tag);
    else if (token.tag === 'br') add([lineBreak()]);
    else if (token.tag === 'img') {
      const found = image(token.attrs.src, token.attrs.alt, at, context);
      if (found) add([found]);
    } else if (hidden.has(token.tag)) {
      context.report.add('embed removed', html, at);
      skipping = token.tag;
    } else if (!single.has(token.tag))
      stack.push(enter(token, top(), at, context));
  }
  return readRuns(pieces, context);
}

function close(stack: Open[], tag: string) {
  const index = stack.findLastIndex((open) => open.tag === tag);
  if (index > 0) stack.length = index;
}
