import type { TextMark } from '../migrate/nodes.ts';
import { paletteColor, textStyle } from '../migrate/style.ts';
import {
  nearestThemeColor,
  nearestTint,
  type ThemeColorName,
} from '../nearest-color.ts';
import type { DocxContext } from './context.ts';
import type { RunLook } from './looks.ts';
import type { ResolvedStyle } from './styles.ts';
import { isMonospaced } from './symbols.ts';
import { pick } from './xml.ts';

const paletteNames: Record<ThemeColorName, string> = {
  accent: 'blue',
  danger: 'red',
  success: 'green',
  warning: 'yellow',
};

/** Word's highlighter pens, which it saves by name. */
const pens: Record<string, string> = {
  yellow: 'yellow',
  darkYellow: 'yellow',
  green: 'green',
  darkGreen: 'green',
  cyan: 'blue',
  darkCyan: 'blue',
  blue: 'blue',
  darkBlue: 'blue',
  magenta: 'pink',
  darkMagenta: 'purple',
  red: 'red',
  darkRed: 'red',
};

const channels = (hex: string) =>
  [0, 2, 4].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as [
    number,
    number,
    number,
  ];

/** Colors follow the theme, as they do in pasted text, so dark pages work. */
function textColor(hex: string, at: string, { report }: DocxContext) {
  const rgb = channels(hex);
  const name = nearestThemeColor(rgb);
  const light = Math.max(...rgb);
  // Nearly black is the text of the page, and white was on something dark.
  const isPlain = !name && (light < 0x50 || light > 0xe0);
  if (isPlain) return undefined;
  report.add('color changed', '#' + hex, at);
  return paletteColor(name ? paletteNames[name] : 'gray', 'text');
}

function markColor(mark: string, at: string, { report }: DocxContext) {
  const pen = pick(pens, mark);
  if (pen) return paletteColor(pen, 'mark');
  if (!/^[\da-f]{6}$/.test(mark)) {
    report.add('color removed', mark, at);
    return undefined;
  }
  const rgb = channels(mark);
  const name = nearestTint(rgb);
  if (name) {
    report.add('color changed', '#' + mark, at);
    return paletteColor(paletteNames[name], 'mark');
  }
  if (Math.min(...rgb) < 0xfa) report.add('color removed', '#' + mark, at);
  return undefined;
}

export interface TextPlace {
  style: ResolvedStyle;
  /** Headings and captions have a look of their own in the editor. */
  isPlain: boolean;
  isLink: boolean;
  at: string;
}

const isCodeName = (name: string) =>
  /^(?:inline ?code|code(?: char| ?text)?|html code|source text|verbatim char|行内代码)$/.test(
    name
  );

/** The marks and the style of a run, next to what its block already says. */
export function lookOf(
  direct: RunLook,
  character: ResolvedStyle,
  place: TextPlace,
  context: DocxContext
): { marks: TextMark[]; style: string; hidden: boolean } {
  const base = place.isPlain ? {} : place.style.run;
  const own = { ...character.run, ...direct };
  const look: RunLook = { ...base, ...own };
  const marks: TextMark[] = [];
  const isLink = place.isLink || character.name === 'hyperlink';
  if (look.bold && !place.isPlain) marks.push('bold');
  if (look.italic) marks.push('italic');
  if (look.strike) marks.push('strike');
  if (look.underline && !isLink) marks.push('underline');
  if (look.position === 'superscript' || look.position === 'subscript')
    marks.push(look.position);
  const isCode =
    isCodeName(character.name) ||
    (!context.bodyIsMonospaced && isMonospaced(look.font));
  if (isCode) marks.push('code');
  const hidden = look.hidden === true;
  if (isCode || hidden) return { marks, style: '', hidden };
  const { report } = context;
  if (own.font && own.font !== place.style.run.font && !isMonospaced(own.font))
    report.add('font removed', own.font, place.at);
  const ratio = (look.size ?? context.bodySize) / context.bodySize;
  const color = look.color && !isLink ? look.color : undefined;
  if (look.caps || look.smallCaps)
    report.add(
      'text-format removed',
      look.caps ? 'capitals' : 'small capitals',
      place.at
    );
  const style = textStyle(
    {
      color: color && textColor(color, place.at, context),
      background: look.mark && markColor(look.mark, place.at, context),
      fontSize:
        !place.isPlain && !look.position && Math.abs(ratio - 1) >= 0.15
          ? `${Math.round(ratio * 100) / 100}em`
          : undefined,
    },
    place.at,
    context
  );
  return { marks, style, hidden };
}
