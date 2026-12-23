import type { LexicalEditor } from 'lexical';
import type { EditorMessages } from './editor-messages.tsx';
import { formatMessage } from './message-format.ts';

/** Words of the editor and the language for numbers and plurals. */
export type Voice = readonly [messages: EditorMessages, locale: string];

interface Announcer {
  region: HTMLElement;
  readVoice: () => Voice;
  /** How often it spoke. */
  said: number;
}

const announcers = new WeakMap<LexicalEditor, Announcer>();

/** Long enough to be read, short enough not to be found later while browsing. */
const KEPT = 7000;

/** Until a menu has closed and the change has spoken for itself. */
const SETTLED = 150;

/**
 * Says something to people who use a screen reader, such as "Row inserted".
 * One region per editor, so a new message replaces one that was not read yet.
 */
export function announce(
  editor: LexicalEditor,
  message: string | ((...voice: Voice) => string)
): void {
  const announcer = announcers.get(editor);
  if (!announcer) return;
  const { region, readVoice } = announcer;
  const words = typeof message === 'string' ? message : message(...readVoice());
  if (!words) return;
  announcer.said++;
  // The same words again are only read when the text changes.
  const isRepeated = region.textContent === words;
  region.textContent = isRepeated ? `${words}\u200b` : words;
}

/** Undefined where nobody mounted `EditorAccess`. */
export const voiceOf = (editor: LexicalEditor): Voice | undefined =>
  announcers.get(editor)?.readVoice();

/** The language of the page around an editor, for text put into documents. */
export const localeOf = (editor: LexicalEditor): string =>
  voiceOf(editor)?.[1] ?? 'en';

/**
 * Runs an action of a menu and says that it is done, unless the change has
 * already been told or the action opened something else.
 */
export function announceAction(
  editor: LexicalEditor,
  action: string,
  run: () => void
): void {
  const before = announcers.get(editor)?.said;
  run();
  setTimeout(() => {
    const root = editor.getRootElement();
    if (!root || root.ownerDocument.activeElement !== root) return;
    if (announcers.get(editor)?.said === before)
      announce(editor, ({ announcements }) =>
        formatMessage(announcements.done, { action })
      );
  }, SETTLED);
}

/** False where nobody mounted `EditorAccess`, so a count speaks for itself. */
export const hasAnnouncer = (editor: LexicalEditor): boolean =>
  announcers.has(editor);

/** Makes an element say the messages of an editor. */
export function bindAnnouncer(
  editor: LexicalEditor,
  region: HTMLElement,
  readVoice: () => Voice
): () => void {
  let timer = 0;
  const forget = new MutationObserver(() => {
    window.clearTimeout(timer);
    if (region.textContent)
      timer = window.setTimeout(() => region.replaceChildren(), KEPT);
  });
  forget.observe(region, { childList: true });
  const announcer = { region, readVoice, said: 0 };
  announcers.set(editor, announcer);
  return () => {
    forget.disconnect();
    window.clearTimeout(timer);
    if (announcers.get(editor) === announcer) announcers.delete(editor);
  };
}
