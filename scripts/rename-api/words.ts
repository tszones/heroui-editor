import { ambiguous, callables, internal, types, values } from './names.ts';

const words: Readonly<Record<string, string>> = {
  ...callables,
  ...values,
  ...types,
  ...internal,
};
const plain = Object.keys(words).filter((word) => !ambiguous.has(word));

export function wordPattern(names: readonly string[]): RegExp {
  const any = names.map((name) => name.replace('$', '\\$')).join('|');
  return new RegExp(`(?<![\\w$-])(?:${any})(?![\\w$-])`, 'g');
}

export const plainWords = wordPattern(plain);
export const swap = (word: string) => words[word] ?? word;

/** Code inside strings: snippets the site shows and pages that tests build. */
export function rewriteText(source: string): string {
  return source
    .replace(
      /(<(?:Editor|BasicEditor|BlockEditor)\b[^<>]*?\s)ariaLabel=/g,
      '$1aria-label='
    )
    .replace(/(['"`])ariaLabel="/g, '$1aria-label="')
    .replace(/(\bwith |通过 )initialState\b/g, '$1defaultValue');
}
