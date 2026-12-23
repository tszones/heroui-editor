/**
 * Names carry the usual prefix of their namespace, such as `w:p`, whatever
 * prefix the file uses. `text` is only kept where Word stores words.
 */
export interface XmlElement {
  name: string;
  attributes: Readonly<Record<string, string | undefined>>;
  children: XmlElement[];
  text: string;
}

/** Looks up a word from the file, which may be `constructor`. */
export const pick = <Value>(
  table: Readonly<Record<string, Value>>,
  key: string | undefined
): Value | undefined =>
  key !== undefined && Object.hasOwn(table, key) ? table[key] : undefined;

export const child = (element: XmlElement | undefined, name: string) =>
  element?.children.find((item) => item.name === name);

export const childrenOf = (element: XmlElement | undefined, name: string) =>
  element?.children.filter((item) => item.name === name) ?? [];

/** The `w:val` of a child, which is how Word stores most settings. */
export const valueOf = (element: XmlElement | undefined, name: string) =>
  child(element, name)?.attributes['w:val'];

/** On, off, or not mentioned. */
export function flagOf(
  element: XmlElement | undefined,
  name: string
): boolean | undefined {
  const found = child(element, name);
  if (!found) return undefined;
  return !/^(?:0|false|off|none)$/.test(found.attributes['w:val'] ?? 'true');
}

export function* descendants(element: XmlElement): Generator<XmlElement> {
  for (const item of element.children) {
    yield item;
    yield* descendants(item);
  }
}

export const find = (element: XmlElement | undefined, name: string) => {
  if (element)
    for (const item of descendants(element))
      if (item.name === name) return item;
  return undefined;
};

/** The words in an element, with a line for every paragraph. */
export function plainText(element: XmlElement | undefined): string {
  if (!element) return '';
  const lines: string[] = [''];
  for (const item of descendants(element)) {
    if (item.name === 'w:p') lines.push('');
    else if (/:t$/.test(item.name)) lines[lines.length - 1] += item.text;
    else if (/^w:(?:tab|br)$/.test(item.name)) lines[lines.length - 1] += ' ';
  }
  return lines
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}
