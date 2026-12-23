/** The values of the `type` attribute of `<ol>` and three of our own, with their CSS names. */
export const listNumberings = {
  '1': 'decimal',
  a: 'lower-alpha',
  A: 'upper-alpha',
  i: 'lower-roman',
  I: 'upper-roman',
  '(1)': 'list-paren',
  一: 'cjk-ideographic',
  /** 1, a, i: another one for every level of the list. */
  levels: 'levels',
} as const;
/** For whatever draws the numbers: the browser, or a block style. The rest is in `list-numbers.css`. */
export const numberingClass =
  '[--list-numbering:decimal] data-[numbering=lower-alpha]:[--list-numbering:lower-alpha] data-[numbering=upper-alpha]:[--list-numbering:upper-alpha] data-[numbering=lower-roman]:[--list-numbering:lower-roman] data-[numbering=upper-roman]:[--list-numbering:upper-roman]';

export type ListNumbering = keyof typeof listNumberings;

export const isListNumbering = (value: unknown): value is ListNumbering =>
  typeof value === 'string' && Object.hasOwn(listNumberings, value);

/** What `<ol type>` knows. */
type HtmlType = 'a' | 'A' | 'i' | 'I';
const isHtmlType = (value: ListNumbering): value is HtmlType =>
  /^[ai]$/i.test(value);

/**
 * `type` is for pages without our styles. The theme reads `data-numbering`:
 * CSS cannot tell `type="a"` from `type="A"` in every browser.
 */
export function numberingAttributes(value: unknown): {
  type?: HtmlType;
  'data-numbering'?: string;
} {
  if (!isListNumbering(value) || value === '1') return {};
  return {
    ...(isHtmlType(value) && { type: value }),
    'data-numbering': listNumberings[value],
  };
}
