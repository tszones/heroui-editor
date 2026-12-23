import type { LexicalEditor } from 'lexical';
import type { MessageSource } from './first-messages.tsx';

/** Where the words come from, and the language for numbers and plurals. */
export type VoiceSource = readonly [source: MessageSource, locale: string];

interface Announcer {
  region: HTMLElement;
  readVoice: () => VoiceSource;
  /** How often it spoke. */
  said: number;
}

const announcers = new WeakMap<LexicalEditor, Announcer>();

/** Long enough to be read, short enough not to be found later while browsing. */
const KEPT = 7000;

/**
 * Says something to people who use a screen reader, such as "Row inserted".
 * `announce` does the same
 * with all words of the editor. One region per editor, so a new message
 * replaces one that was not read yet.
 */
export function say(
  editor: LexicalEditor,
  message: string | ((...voice: VoiceSource) => string)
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
export const voiceSourceOf = (editor: LexicalEditor): VoiceSource | undefined =>
  announcers.get(editor)?.readVoice();

/** The language of the page around an editor, for text put into documents. */
export const localeOf = (editor: LexicalEditor): string =>
  voiceSourceOf(editor)?.[1] ?? 'en';

/** Tells whether something was said in the meantime. */
export const timesSpoken = (editor: LexicalEditor): number | undefined =>
  announcers.get(editor)?.said;

/** False where nobody mounted `EditorAccess`, so a count speaks for itself. */
export const hasAnnouncer = (editor: LexicalEditor): boolean =>
  announcers.has(editor);

/** Makes an element say the messages of an editor. */
export function bindAnnouncer(
  editor: LexicalEditor,
  region: HTMLElement,
  readVoice: () => VoiceSource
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
