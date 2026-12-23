import { HISTORY_MERGE_TAG, type LexicalEditor, type NodeKey } from 'lexical';
import { $isBlankCaption } from './image-caption.ts';
import { $removeCaption } from './image-caption-remove.ts';
import { $selectedCaption } from './image-caption-selected.ts';
import { $getCaption } from './image-query.ts';
import { $getImageNode } from './image-select-query.ts';

/** Closes a caption that was left empty, once no pointer is down. */
export function registerEmptyCaptions(editor: LexicalEditor): () => void {
  let open: NodeKey | null = null;
  const close = (key: NodeKey) =>
    editor.update(
      () => {
        const image = $getImageNode(key);
        const caption = image && $getCaption(image);
        if (!caption || $selectedCaption()?.image.is(image)) return;
        if ($isBlankCaption(caption)) $removeCaption(image);
      },
      { tag: HISTORY_MERGE_TAG }
    );
  let pressed = false;
  let left: NodeKey | null = null;
  const press = () => {
    pressed = true;
  };
  // The picture under the pointer must not move before the click is over.
  const release = () => {
    pressed = false;
    if (left) setTimeout(close, 0, left);
    left = null;
  };
  // There is no window yet when a server renders the editor.
  const stopPointer = editor.registerRootListener((root) => {
    const view = root?.ownerDocument.defaultView;
    if (!view) return;
    const options = { capture: true };
    view.addEventListener('pointerdown', press, options);
    view.addEventListener('pointerup', release, options);
    view.addEventListener('pointercancel', release, options);
    return () => {
      view.removeEventListener('pointerdown', press, options);
      view.removeEventListener('pointerup', release, options);
      view.removeEventListener('pointercancel', release, options);
    };
  });
  const stop = editor.registerUpdateListener(({ editorState }) => {
    const key = editorState.read(
      () => $selectedCaption()?.image.getKey() ?? null
    );
    const before = open;
    open = key;
    if (!before || before === key) return;
    if (pressed) left = before;
    else close(before);
  });
  return () => {
    stopPointer();
    stop();
  };
}
