import type { LexicalEditor } from 'lexical';
import { announce, type Voice } from './announce.ts';
import { formatMessage } from './message-format.ts';

/** Long enough to finish a word before the count is read. */
const PAUSE = 600;

/** Says which match is shown and how many were replaced, once per change. */
export function createFindSpeaker(editor: LexicalEditor) {
  let replaced = 0;
  let said = '';
  const messageFor =
    (index: number, count: number) =>
    (...[{ find, announcements }, locale]: Voice) => {
      const place = count
        ? formatMessage(find.matchCount, { index: index + 1, count }, locale)
        : find.noMatches;
      const message = replaced
        ? `${formatMessage(announcements.replaced, { count: replaced }, locale)}. ${place}`
        : place;
      const isNew = message !== said;
      replaced = 0;
      said = message;
      return isNew ? message : '';
    };
  return {
    /** Returns a way to keep quiet when something newer comes first. */
    show(text: string, index: number, count: number): () => void {
      if (!text) said = '';
      const timer = window.setTimeout(() => {
        // Somebody writing in the text is not looking for the next match.
        const { activeElement } = document;
        if (!text || editor.getRootElement() === activeElement) return;
        announce(editor, messageFor(index, count));
      }, PAUSE);
      return () => window.clearTimeout(timer);
    },
    replaced(count: number): void {
      replaced = count;
    },
  };
}
