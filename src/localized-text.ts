/** One text, or one per language tag, e.g. `{ en: 'Zebra', 'zh-CN': '斑马纹' }`. */
export type LocalizedText = string | Readonly<Record<string, string>>;

export function localizedText(text: LocalizedText, locale: string): string {
  if (typeof text === 'string') return text;
  const exact = text[locale];
  if (exact) return exact;
  const language = locale.split('-')[0];
  const tag = Object.keys(text).find((key) => key.split('-')[0] === language);
  return (tag ? text[tag] : Object.values(text)[0]) ?? '';
}

/** Every spelling, so a search finds the English name in any language. */
export const everyText = (text: LocalizedText): string[] =>
  typeof text === 'string' ? [text] : Object.values(text);
