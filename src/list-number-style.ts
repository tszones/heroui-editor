/** The values of the `type` attribute of `<ol>`, and their CSS names. */
export const listNumberings = {
  '1': 'decimal',
  a: 'lower-alpha',
  A: 'upper-alpha',
  i: 'lower-roman',
  I: 'upper-roman',
} as const;
/** For whatever draws the numbers: the browser, or a block style. */
export const numberingClass =
  '[--list-numbering:decimal] data-[numbering=lower-alpha]:[--list-numbering:lower-alpha] data-[numbering=upper-alpha]:[--list-numbering:upper-alpha] data-[numbering=lower-roman]:[--list-numbering:lower-roman] data-[numbering=upper-roman]:[--list-numbering:upper-roman]';

export type ListNumbering = keyof typeof listNumberings;

export const isListNumbering = (value: unknown): value is ListNumbering =>
  typeof value === 'string' && Object.hasOwn(listNumberings, value);

/**
 * `type` is for pages without our styles. The theme reads `data-numbering`:
 * CSS cannot tell `type="a"` from `type="A"` in every browser.
 */
export function numberingAttributes(value: unknown): {
  type?: Exclude<ListNumbering, '1'>;
  'data-numbering'?: string;
} {
  if (!isListNumbering(value) || value === '1') return {};
  return { type: value, 'data-numbering': listNumberings[value] };
}
