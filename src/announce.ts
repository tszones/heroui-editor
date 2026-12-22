import type { LexicalEditor } from 'lexical';
import type { EditorMessages } from './editor-messages.tsx';

/** Words of the editor and the language for numbers and plurals. */
export type Voice = readonly [messages: EditorMessages, locale: string];

interface Announcer {
  region: HTMLElement;
  readVoice: () => Voice;
}

const announcers = new WeakMap<LexicalEditor, Announcer>();

/** Long enough to be read, short enough not to be found later while browsing. */
const KEPT = 7000;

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
  // The same words again are only read when the text changes.
  const isRepeated = region.textContent === words;
  region.textContent = isRepeated ? `${words}\u200b` : words;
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
  const announcer = { region, readVoice };
  announcers.set(editor, announcer);
  return () => {
    forget.disconnect();
    window.clearTimeout(timer);
    if (announcers.get(editor) === announcer) announcers.delete(editor);
  };
}
