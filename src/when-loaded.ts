import { $getSelection, type LexicalEditor } from 'lexical';
import type { demandStore } from './demand-store.ts';
import { whenIdle } from './when-idle.ts';

/** Runs with the module, now or once it is there. Returns the cleanup. */
export function whenLoaded<T>(
  { listen, read }: Pick<ReturnType<typeof demandStore<T>>, 'listen' | 'read'>,
  run: (module: T) => () => void
): () => void {
  let stop: (() => void) | undefined;
  const attach = () => {
    const state = read();
    if (!stop && 'module' in state) stop = run(state.module);
  };
  const stopListening = listen(attach);
  attach();
  return () => {
    stopListening();
    stop?.();
  };
}

const signals = ['pointerover', 'focusin', 'keydown', 'dragenter'] as const;

/**
 * Asks after the first paint of an editor people can write in. A pointer, a
 * dragged file, the focus or a caret set by code asks at once.
 */
export function askBeforeWriting(
  editor: LexicalEditor,
  ask: () => void
): () => void {
  const start = () => {
    if (editor.isEditable()) ask();
  };
  const stopRoot = editor.registerRootListener((root) => {
    if (!root) return;
    if (root.contains(root.ownerDocument.activeElement)) start();
    const stopIdle = whenIdle(start);
    for (const signal of signals) root.addEventListener(signal, start);
    return () => {
      stopIdle();
      for (const signal of signals) root.removeEventListener(signal, start);
    };
  });
  const stopCaret = editor.registerUpdateListener(({ editorState }) => {
    if (!editorState.read($getSelection)) return;
    stopCaret();
    start();
  });
  return () => {
    stopCaret();
    stopRoot();
  };
}
