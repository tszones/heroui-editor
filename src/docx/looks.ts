import { child, flagOf, pick, valueOf, type XmlElement } from './xml.ts';

/** How text looks. A missing key means nothing was said about it. */
export interface RunLook {
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  underline?: boolean;
  caps?: boolean;
  smallCaps?: boolean;
  hidden?: boolean;
  position?: 'superscript' | 'subscript' | 'baseline';
  /** Six hex digits, or empty for the color of the page. */
  color?: string;
  /** Six hex digits or the name of a highlighter pen. Empty for none. */
  mark?: string;
  /** In half points, as Word counts. */
  size?: number;
  font?: string;
  eastAsianFont?: string;
}

export interface ParagraphLook {
  align?: 'start' | 'center' | 'end' | 'justify';
  /** Where the text starts, in twentieths of a point. */
  left?: number;
  firstLine?: number;
  rtl?: boolean;
  /** 0 to 8 for headings, 9 for body text. */
  outline?: number;
  /** The list it belongs to. `0` takes it out of the list of its style. */
  list?: string;
  level?: number;
  pageBreakBefore?: boolean;
  /** A line above or below, which is how Word draws a rule. */
  ruled?: boolean;
  spaced?: boolean;
}

const hex = (value: string | undefined) =>
  value === undefined
    ? undefined
    : /^[\da-f]{6}$/i.test(value)
      ? value.toLowerCase()
      : '';

function markOf(properties: XmlElement): string | undefined {
  const pen = valueOf(properties, 'w:highlight');
  if (pen && pen !== 'none') return pen.slice(0, maxName);
  const shade = child(properties, 'w:shd');
  if (shade) return hex(shade.attributes['w:fill']);
  return pen && '';
}

const positions = {
  superscript: 'superscript',
  subscript: 'subscript',
  baseline: 'baseline',
} as const;

/** Names of fonts and pens are looked at for every run. */
const maxName = 80;

const number = (value: string | undefined) => {
  const parsed = Number.parseFloat(value ?? '');
  return Number.isFinite(parsed) ? parsed : undefined;
};

/** Leaves out what is not set, so one look can be laid over another. */
function defined<T extends object>(look: T): T {
  return Object.fromEntries(
    Object.entries(look).filter(([, value]) => value !== undefined)
  ) as T;
}

export function readRunLook(properties: XmlElement | undefined): RunLook {
  if (!properties?.children.length) return {};
  const fonts = child(properties, 'w:rFonts')?.attributes;
  const position = valueOf(properties, 'w:vertAlign');
  return defined<RunLook>({
    bold: flagOf(properties, 'w:b'),
    italic: flagOf(properties, 'w:i'),
    strike: flagOf(properties, 'w:strike') ?? flagOf(properties, 'w:dstrike'),
    underline: flagOf(properties, 'w:u'),
    caps: flagOf(properties, 'w:caps'),
    smallCaps: flagOf(properties, 'w:smallCaps'),
    hidden: flagOf(properties, 'w:vanish'),
    position: pick<RunLook['position']>(positions, position),
    color: hex(valueOf(properties, 'w:color')),
    mark: markOf(properties),
    size: number(valueOf(properties, 'w:sz')),
    font: (fonts?.['w:ascii'] ?? fonts?.['w:hAnsi'])?.slice(0, maxName),
    eastAsianFont: fonts?.['w:eastAsia']?.slice(0, maxName),
  });
}

const aligns: Record<string, ParagraphLook['align']> = {
  left: 'start',
  start: 'start',
  center: 'center',
  right: 'end',
  end: 'end',
  both: 'justify',
  distribute: 'justify',
  thaiDistribute: 'justify',
};

function isRuled(properties: XmlElement): boolean | undefined {
  const borders = child(properties, 'w:pBdr');
  if (!borders) return undefined;
  const drawn = borders.children.filter(
    ({ attributes }) => !/^(?:nil|none)$/.test(attributes['w:val'] ?? 'none')
  );
  return drawn.length === 1 && /^w:(?:top|bottom)$/.test(drawn[0].name);
}

export function readParagraphLook(
  properties: XmlElement | undefined
): ParagraphLook {
  if (!properties?.children.length) return {};
  const indent = child(properties, 'w:ind')?.attributes;
  const numbering = child(properties, 'w:numPr');
  const spacing = child(properties, 'w:spacing')?.attributes;
  const hanging = number(indent?.['w:hanging']);
  return defined<ParagraphLook>({
    align: pick(aligns, valueOf(properties, 'w:jc')),
    left: number(indent?.['w:left'] ?? indent?.['w:start']),
    firstLine:
      hanging === undefined
        ? number(indent?.['w:firstLineChars'] ?? indent?.['w:firstLine'])
        : -hanging,
    rtl: flagOf(properties, 'w:bidi'),
    outline: number(valueOf(properties, 'w:outlineLvl')),
    list: valueOf(numbering, 'w:numId'),
    level: number(valueOf(numbering, 'w:ilvl')),
    pageBreakBefore: flagOf(properties, 'w:pageBreakBefore'),
    ruled: isRuled(properties),
    spaced: spacing
      ? ['w:line', 'w:before', 'w:after'].some((name) =>
          Number(spacing[name] ?? 0)
        )
      : undefined,
  });
}
