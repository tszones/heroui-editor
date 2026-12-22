import { renameElement } from './paste-dom.ts';

/** Formatting tags that Lexical does not read, and the ones it does. */
const equivalents = {
  del: 's',
  strike: 's',
  ins: 'u',
  kbd: 'code',
  samp: 'code',
  tt: 'code',
  font: 'span',
} as const;

export function importMarks(document: Document): void {
  for (const [from, to] of Object.entries(equivalents))
    for (const element of document.body.querySelectorAll(from))
      renameElement(element, to);
}
