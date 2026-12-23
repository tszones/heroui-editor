import type { LexicalEditor, NodeKey } from 'lexical';
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useRef,
} from 'react';
import { removeImage, selectImage } from './image-commands.ts';

/** Arrow keys pressed within this time are one undo step. */
const SAME_STEP = 1000;

interface Grip {
  editor: LexicalEditor;
  nodeKey: NodeKey;
}

/** Keys on a focused grip. `step` saves a change and says if there was one. */
export function useGripKeys(
  { editor, nodeKey }: Grip,
  step: (key: string, merge: boolean) => boolean
) {
  const last = useRef(0);
  return (event: KeyboardEvent) => {
    // Undo and other shortcuts still belong to the document.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.stopPropagation();
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      removeImage(editor, nodeKey);
      return;
    }
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      editor.getRootElement()?.focus({ preventScroll: true });
      return;
    }
    const now = event.timeStamp;
    const merge = last.current > 0 && now - last.current < SAME_STEP;
    if (!step(event.key, merge)) return;
    event.preventDefault();
    last.current = now;
  };
}

/** Gives a drag up when the grip goes: the page can become read-only meanwhile. */
export function useGripDrag() {
  const stop = useRef(() => {});
  const ref = useCallback(
    (_grip: HTMLElement | null) => () => stop.current(),
    []
  );
  return { ref, stop };
}

/** True when a press starts a drag. The image is selected by then. */
export function pressGrip(
  { editor, nodeKey }: Grip,
  event: PointerEvent
): boolean {
  if (event.button !== 0 || !event.isPrimary) return false;
  // Keeps the caret, the text selection and the page where they are.
  event.preventDefault();
  event.stopPropagation();
  editor.getRootElement()?.focus({ preventScroll: true });
  selectImage(editor, nodeKey);
  return true;
}
