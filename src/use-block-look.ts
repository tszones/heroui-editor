import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey, type NodeKey } from 'lexical';
import { useCallback, useRef, useSyncExternalStore } from 'react';
import { $effectiveLook } from './block-style-dom.ts';
import { type BlockLook, emptyLook, sameLook } from './block-style-state.ts';

/** Saved style, switches and caption of a block. Updates when they change. */
export function useBlockLook(blockKey: NodeKey): BlockLook {
  const [editor] = useLexicalComposerContext();
  const cache = useRef(emptyLook);
  const read = useCallback(() => {
    const next = editor.getEditorState().read(() => {
      const node = $getNodeByKey(blockKey);
      return node ? $effectiveLook(node) : emptyLook;
    });
    if (!sameLook(cache.current, next)) cache.current = next;
    return cache.current;
  }, [editor, blockKey]);
  const subscribe = useCallback(
    (notify: () => void) =>
      editor.registerUpdateListener(({ dirtyElements, dirtyLeaves }) => {
        if (dirtyElements.size || dirtyLeaves.size) notify();
      }),
    [editor]
  );
  return useSyncExternalStore(subscribe, read, read);
}
