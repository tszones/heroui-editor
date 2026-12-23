import type { LexicalEditor } from 'lexical';

/**
 * Runs now, or once the word that is being composed is in the text. Rewriting
 * text under an input method makes it type the word twice. Returns the cleanup.
 */
export function betweenWords(
  editor: LexicalEditor,
  run: () => (() => void) | undefined
): () => void {
  if (!editor.isComposing()) return run() ?? (() => {});
  let isGone = false;
  let stop: (() => void) | undefined;
  // Lexical commits the composed word in an update of its own.
  const stopListening = editor.registerUpdateListener(() => {
    if (editor.isComposing()) return;
    stopListening();
    queueMicrotask(() => {
      if (!isGone) stop = betweenWords(editor, run);
    });
  });
  return () => {
    isGone = true;
    stopListening();
    stop?.();
  };
}
