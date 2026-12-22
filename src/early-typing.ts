import { $findMatchingParent, mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

/**
 * Remembers the paragraphs somebody types into while the Markdown shortcuts are
 * still being downloaded. `replayTyping` then runs the shortcuts on them.
 */
export function watchEarlyTyping(editor: LexicalEditor) {
  const paragraphs = new Set<NodeKey>();
  let typing = false;
  const note = () => {
    typing = true;
  };
  const stop = mergeRegister(
    editor.registerRootListener((root) => {
      root?.addEventListener('beforeinput', note);
      return () => root?.removeEventListener('beforeinput', note);
    }),
    editor.registerUpdateListener(({ editorState, dirtyLeaves }) => {
      if (!typing || dirtyLeaves.size === 0) return;
      typing = false;
      const paragraph = editorState.read(() => {
        const selection = $getSelection();
        return $isRangeSelection(selection)
          ? $findMatchingParent(selection.anchor.getNode(), $isParagraphNode)
          : null;
      });
      if (paragraph) paragraphs.add(paragraph.getKey());
    })
  );
  return { paragraphs, stop };
}
