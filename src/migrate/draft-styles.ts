import type { TextMark } from './nodes.ts';
import { type TextLook, themeHighlight } from './style.ts';
import { isRecord } from './types.ts';

/** The part of a `customStyleMap` entry that text in the editor can show. */
export interface DraftStyle {
  [property: string]: unknown;
  backgroundColor?: string;
  color?: string;
  fontFamily?: string;
  fontSize?: number | string;
  fontStyle?: string;
  fontWeight?: number | string;
  textDecoration?: string;
}

const marks: Record<string, TextMark> = {
  bold: 'bold',
  italic: 'italic',
  quotation: 'italic',
  underline: 'underline',
  insert: 'underline',
  strikethrough: 'strike',
  strike: 'strike',
  delete: 'strike',
  code: 'code',
  keyboard: 'code',
  kbd: 'code',
  sample: 'code',
  superscript: 'superscript',
  sup: 'superscript',
  subscript: 'subscript',
  sub: 'subscript',
};

/** The colors of the example in the Draft.js repository. */
const colorNames = /^(?:red|orange|yellow|green|blue|indigo|violet)$/;
const colorValue = /^(?:#[\da-f]{3,8}|(?:rgb|hsl)a?\(.+\))$/i;
/** `color-red` of react-draft-wysiwyg, `CUSTOM_COLOR_red` and `SIZE:16`. */
const valued =
  /^(?:custom_)?(color|background_?color|bgcolor|bg|font_?size|size|font_?family|font)[-:_](.+)$/i;
const looks: Record<string, keyof TextLook> = {
  color: 'color',
  backgroundcolor: 'background',
  bgcolor: 'background',
  bg: 'background',
  fontsize: 'fontSize',
  size: 'fontSize',
  fontfamily: 'fontFamily',
  font: 'fontFamily',
};

/** html-to-draftjs cuts the first and last quote off a list of font names. */
const fontNames = (value: string) =>
  value
    .split(',')
    .map((name) =>
      name.replace(/[^"']/g, '').length % 2 ? name.replace(/["']/g, '') : name
    )
    .join(',');

export interface TextFormat {
  marks: TextMark[];
  look: TextLook;
}

function fromStyleMap(
  { color, backgroundColor, fontFamily, fontSize, ...style }: DraftStyle,
  { marks, look }: TextFormat
) {
  const weight = style.fontWeight;
  if (weight === 'bold' || weight === 'bolder' || Number(weight) >= 600)
    marks.push('bold');
  if (style.fontStyle === 'italic') marks.push('italic');
  const lines = String(style.textDecoration ?? '');
  if (lines.includes('underline')) marks.push('underline');
  if (lines.includes('line-through')) marks.push('strike');
  if (color) look.color = color;
  if (backgroundColor) look.background = backgroundColor;
  if (fontFamily) look.fontFamily = fontFamily;
  if (fontSize) look.fontSize = fontSize;
}

/** Adds one inline style to `format`. False when the editor has none like it. */
export function applyStyle(
  name: string,
  format: TextFormat,
  styleMap: Readonly<Record<string, DraftStyle>> = {}
): boolean {
  const own = Object.hasOwn(styleMap, name) ? styleMap[name] : undefined;
  const mark = marks[name.toLowerCase()];
  const [, setting = '', value] = valued.exec(name) ?? [];
  const look = looks[setting.toLowerCase().replace('_', '')];
  if (isRecord(own)) fromStyleMap(own, format);
  else if (mark) format.marks.push(mark);
  else if (/^(?:highlight|mark)$/i.test(name))
    format.look.background = themeHighlight(undefined);
  else if (/^small$/i.test(name)) format.look.fontSize = '0.8em';
  else if (look)
    format.look[look] = look === 'fontFamily' ? fontNames(value) : value;
  else if (colorNames.test(name) || colorValue.test(name))
    format.look.color = name;
  else return false;
  return true;
}
