import { $isListItemNode, $isListNode } from '@lexical/list';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $getNodeByKey,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { ImageNode } from './image-node.tsx';
import type { EditorImage } from './image-source.ts';

export interface ListItemInfo {
  key: NodeKey;
  checked: boolean;
}

/** Reads one value of a block as text, so React can compare it. */
function useNodeText(
  blockKey: NodeKey,
  $read: (node: LexicalNode) => string
): string {
  const [editor] = useLexicalComposerContext();
  const read = () =>
    editor.getEditorState().read(() => {
      const node = $getNodeByKey(blockKey);
      return node ? $read(node) : '';
    });
  const subscribe = useCallback(
    (notify: () => void) => editor.registerUpdateListener(notify),
    [editor]
  );
  return useSyncExternalStore(subscribe, read, read);
}

/** Items of a list, nested lists aside. Updates as they change. */
export function useListItems(blockKey: NodeKey): readonly ListItemInfo[] {
  const text = useNodeText(blockKey, (list) =>
    $isListNode(list)
      ? list
          .getChildren()
          .filter($isListItemNode)
          .filter((item) => !$isListNode(item.getFirstChild()))
          .map((item) => `${item.getKey()}:${item.getChecked() ? 1 : 0}`)
          .join(' ')
      : ''
  );
  return useMemo(
    () =>
      text
        .split(' ')
        .filter(Boolean)
        .map((item) => {
          const [key, checked] = item.split(':');
          return { key, checked: checked === '1' };
        }),
    [text]
  );
}

/** Address and description of an image block. */
export function useBlockImage(blockKey: NodeKey): EditorImage | null {
  const text = useNodeText(blockKey, (node) =>
    node instanceof ImageNode ? JSON.stringify(node.getImage()) : ''
  );
  return useMemo(() => (text ? JSON.parse(text) : null), [text]);
}

/** Text of a block, without anything a style draws around it. */
export function readBlockText(editor: LexicalEditor, key: NodeKey): string {
  return editor
    .getEditorState()
    .read(() => $getNodeByKey(key)?.getTextContent() ?? '');
}
