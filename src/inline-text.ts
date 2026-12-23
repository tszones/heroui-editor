import { parseBlockData, readBlockData } from './block-data.ts';
import type { InlineDefinition } from './define-inline.ts';
import { localizedText } from './localized-text.ts';

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

/** What it says in plain text. Never empty, so that nothing gets lost. */
export const inlineText = (
  { type, toText }: InlineDefinition,
  data: object
): string => `${toText(data) ?? ''}`.replace(/\s+/g, ' ').trim() || type;

/** "Status: Done" for a screen reader. */
export function inlineName(
  definition: InlineDefinition,
  data: object,
  lang: string
): string {
  const own = definition.toName?.(data, lang) ?? inlineText(definition, data);
  const colon = lang.startsWith('zh') ? '：' : ': ';
  return `${localizedText(definition.label, lang)}${colon}${own}`;
}

/** The fields that the text alone does not tell. */
function restOf(definition: InlineDefinition, text: string, data: object) {
  const told = { ...definition.data, ...definition.fromText?.(text) };
  return Object.entries(data).filter(
    ([name, value]) => !same(value, Reflect.get(told, name))
  );
}

/** `:status[Done]`, with the other fields as JSON behind it. */
export function writeInline(
  definition: InlineDefinition,
  data: object
): string {
  const text = inlineText(definition, data);
  const rest = restOf(definition, text, data);
  const words = text.replace(/[\\[\]]/g, '\\$&');
  const fields = rest.length ? JSON.stringify(Object.fromEntries(rest)) : '';
  return `:${definition.type}[${words}]${fields}`;
}

/** Finds what `writeInline` wrote. Braces may be nested once, as in JSON. */
export const inlinePattern = (type: string): RegExp =>
  new RegExp(
    `:${type}\\[((?:\\\\.|[^\\\\\\]\\n])*)\\](\\{(?:"(?:\\\\.|[^"\\\\\\n])*"|[^{}"\\n]|\\{[^{}\\n]*\\})*\\})?`
  );

export function inlineFields(
  definition: InlineDefinition,
  words: string,
  fields?: string
): object {
  const text = words.replace(/\\(.)/g, '$1');
  return readInlineData(definition, {
    ...definition.data,
    ...definition.fromText?.(text),
    ...parseBlockData(fields),
  });
}

/** Fields of a saved one. Damaged fields start over. */
export const readInlineData = (
  { type, data, upgrade }: InlineDefinition,
  saved: object
): object => readBlockData({ type, data, upgrade }, { ...saved });
