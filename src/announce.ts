import type { LexicalEditor } from 'lexical';
import {
  say,
  timesSpoken,
  type VoiceSource,
  voiceSourceOf,
} from './announcer.ts';
import { type EditorMessages, readEditorMessages } from './editor-messages.tsx';
import { formatMessage } from './message-format.ts';

/** Words of the editor and the language for numbers and plurals. */
export type Voice = readonly [messages: EditorMessages, locale: string];

/** Until a menu has closed and the change has spoken for itself. */
const SETTLED = 150;

const wordsOf = ([source, locale]: VoiceSource): Voice => [
  readEditorMessages(source),
  locale,
];

/** Undefined where nobody mounted `EditorAccess`. */
export function voiceOf(editor: LexicalEditor): Voice | undefined {
  const source = voiceSourceOf(editor);
  return source && wordsOf(source);
}

/** Says something to people who use a screen reader, such as "Row inserted". */
export const announce = (
  editor: LexicalEditor,
  message: string | ((...voice: Voice) => string)
): void =>
  say(
    editor,
    typeof message === 'string'
      ? message
      : (...source) => message(...wordsOf(source))
  );

/**
 * Runs an action of a menu and says that it is done, unless the change has
 * already been told or the action opened something else.
 */
export function announceAction(
  editor: LexicalEditor,
  action: string,
  run: () => void
): void {
  const before = timesSpoken(editor);
  run();
  setTimeout(() => {
    const root = editor.getRootElement();
    if (!root || root.ownerDocument.activeElement !== root) return;
    if (timesSpoken(editor) === before)
      announce(editor, ({ announcements }) =>
        formatMessage(announcements.done, { action })
      );
  }, SETTLED);
}
