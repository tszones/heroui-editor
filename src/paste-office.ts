import type { ListNumbering } from './list-number-style.ts';
import { rawStyle, renameElement, unwrapElement } from './paste-dom.ts';
import { type FlatListItem, nestListItems } from './paste-lists.ts';

/** What the style sheet says about lists and headings. */
interface OfficeStyles {
  /** `l0:level1` to its number format. */
  formats: Map<string, string>;
  /** Class name to outline level, 1 to 9. */
  outlines: Map<string, number>;
}

function readStyles(document: Document): OfficeStyles {
  const formats = new Map<string, string>();
  const outlines = new Map<string, number>();
  const css = Array.from(
    document.querySelectorAll('style'),
    (style) => style.textContent ?? ''
  ).join('\n');
  // The browser drops `@list` and `mso-` rules, so read the text.
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const level = selector.match(/@list\s+(l\d+:level\d+)/)?.[1];
    const format = body.match(/mso-level-number-format:\s*([\w-]+)/)?.[1];
    if (level) formats.set(level, format ?? 'decimal');
    const outline = body.match(/mso-outline-level:\s*(\d)/)?.[1];
    if (outline)
      for (const [, name] of selector.matchAll(/\.([\w-]+)/g))
        outlines.set(name, Number(outline));
  }
  return { formats, outlines };
}

const officeNumbering: Record<string, ListNumbering | undefined> = {
  'alpha-lower': 'a',
  'alpha-upper': 'A',
  'roman-lower': 'i',
  'roman-upper': 'I',
};

const romanDigits: Record<string, number> = {
  i: 1,
  v: 5,
  x: 10,
  l: 50,
  c: 100,
  d: 500,
  m: 1000,
};

/** `c` is 3 in letters; Word counts z, aa, bb. In Roman numerals it is 100. */
function letterValue(marker: string, numbering: ListNumbering): number {
  const letters = marker.toLowerCase().replace(/[^a-z]/g, '');
  if (!letters) return 0;
  if (numbering === 'a' || numbering === 'A')
    return (letters.length - 1) * 26 + letters.charCodeAt(0) - 96;
  const digits = Array.from(letters, (letter) => romanDigits[letter] ?? 0);
  return digits.reduce(
    (sum, digit, index) =>
      sum + (digit < (digits[index + 1] ?? 0) ? -digit : digit),
    0
  );
}

const chineseDigits = '一二三四五六七八九十';

/** The position a marker such as `3.`, `c)`, `（三）` or `③` stands for. */
function markerValue(marker: string): number {
  const digits = marker.match(/(\d+)\D*$/)?.[1];
  if (digits) return Number(digits);
  const character = marker.replace(/[\s()（）.、]/g, '').charAt(0);
  const circled = character.charCodeAt(0) - 0x245f;
  if (circled >= 1 && circled <= 20) return circled;
  return chineseDigits.indexOf(character) + 1;
}

const numberMarker =
  /^[(（]?(?:[\d.]+|[a-z]{1,4}|[一二三四五六七八九十百]+|[①-⑳])[.)）、]?$/i;

function readKind(
  marker: string,
  format: string | undefined
): FlatListItem['kind'] {
  if (/[☐☑☒]/.test(marker)) return 'check';
  if (format)
    return /^(?:bullet|image|none)$/.test(format) ? 'bullet' : 'number';
  // A lone letter is a symbol font's bullet.
  return numberMarker.test(marker) && !/^[a-z]$/i.test(marker)
    ? 'number'
    : 'bullet';
}

/** Word draws the marker as text inside `mso-list:Ignore`. */
function takeMarker(block: Element): string {
  for (const element of block.querySelectorAll('[style*="mso-list"]')) {
    if (!/mso-list:\s*ignore/i.test(rawStyle(element))) continue;
    const text = (element.textContent ?? '')
      .replace(/[\s\u00a0]+/g, ' ')
      .trim();
    element.remove();
    return text;
  }
  return '';
}

function readListItem(
  element: Element,
  formats: OfficeStyles['formats']
): FlatListItem | null {
  const match = rawStyle(element).match(
    /mso-list:\s*(l\d+)\s+level(\d+)(?:\s+(lfo\d+))?/
  );
  if (!match) return null;
  const [, id, level, override = ''] = match;
  const marker = takeMarker(element);
  const format = formats.get(`${id}:level${level}`);
  const numbering = officeNumbering[format ?? ''];
  return {
    element,
    level: Number(level),
    list: id + override,
    kind: readKind(marker, format),
    value: numbering ? letterValue(marker, numbering) : markerValue(marker),
    numbering,
    checked: /[☑☒]/.test(marker),
  };
}

const blockClasses = new Map([
  ['MsoTitle', 'h1'],
  ['MsoSubtitle', 'h2'],
  ['MsoQuote', 'blockquote'],
  ['MsoIntenseQuote', 'blockquote'],
]);

function readBlockTag(element: Element, styles: OfficeStyles): string | null {
  const inline = rawStyle(element).match(/mso-outline-level:\s*(\d)/)?.[1];
  let level = Number(inline ?? 0);
  for (const name of element.classList) {
    const tag = blockClasses.get(name);
    if (tag) return tag;
    level ||= styles.outlines.get(name) ?? 0;
  }
  return level > 0 ? `h${Math.min(level, 6)}` : null;
}

export const isOfficeHtml = (html: string) =>
  /urn:schemas-microsoft-com:office:|mso-list:/.test(html);

/**
 * Word and WPS write headings, quotes and lists as paragraphs, and keep the
 * structure in `mso-` styles that browsers ignore.
 */
export function importOffice(document: Document): void {
  const { body } = document;
  const styles = readStyles(document);

  for (const element of Array.from(body.getElementsByTagName('o:p')))
    unwrapElement(element);
  for (const element of body.querySelectorAll('p, div')) {
    const tag = element.closest('td, th')
      ? null
      : readBlockTag(element, styles);
    if (tag) renameElement(element, tag);
  }
  // The number of a numbered heading is part of what the reader sees.
  for (const heading of body.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    const marker = takeMarker(heading);
    if (marker) heading.prepend(`${marker} `);
  }
  const items: FlatListItem[] = [];
  for (const element of body.querySelectorAll('p, div')) {
    const item = readListItem(element, styles.formats);
    if (item) items.push(item);
  }
  nestListItems(items);
}
