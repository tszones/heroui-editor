import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
import {
  $createNodeSelection,
  $getNodeByKey,
  $getSelection,
  $isNodeSelection,
  $setSelection,
  HISTORY_PUSH_TAG,
  type NodeKey,
} from 'lexical';
import type { MouseEvent } from 'react';

/** Selection and removal shared by the file and video blocks. */
export function useFileBlock(nodeKey: NodeKey) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const [selected] = useLexicalNodeSelection(nodeKey);
  const select = (event: MouseEvent) => {
    const target = event.target as Element;
    if (!editor.isEditable() || target.closest('a, button')) return;
    editor.update(() => {
      const current = $getSelection();
      const selection =
        event.shiftKey && $isNodeSelection(current)
          ? current.clone()
          : $createNodeSelection();
      selection.add(nodeKey);
      $setSelection(selection);
    });
  };
  const remove = () => {
    if (!editor.isEditable()) return;
    editor.update(
      () => {
        const node = $getNodeByKey(nodeKey);
        node?.selectNext();
        node?.remove();
      },
      { tag: HISTORY_PUSH_TAG }
    );
    editor.focus();
  };
  return {
    editor,
    editable,
    remove,
    frame: {
      onClick: select,
      'data-selected': selected || undefined,
    },
  };
}
