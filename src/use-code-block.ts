import { $isCodeNode } from '@lexical/code';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey, type LexicalEditor, type NodeKey } from 'lexical';
import { useSyncExternalStore } from 'react';
import { $codeParts, $isCodeGroupNode } from './code-group-node.ts';

export function readCodeSource(editor: LexicalEditor, key: NodeKey): string {
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(key);
    return $isCodeNode(node) ? node.getTextContent() : '';
  });
}

/** Position among grouped code blocks as `index/count`; `0/1` on its own. */
function readPart(editor: LexicalEditor, key: NodeKey): string {
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(key);
    const group = node?.getParent();
    if (!node || !$isCodeGroupNode(group)) return '0/1';
    const parts = $codeParts(group);
    return `${parts.findIndex((part) => part.is(node))}/${parts.length}`;
  });
}

function useEditorValue(read: (editor: LexicalEditor) => string): string {
  const [editor] = useLexicalComposerContext();
  const snapshot = () => read(editor);
  return useSyncExternalStore(
    (notify) => editor.registerUpdateListener(notify),
    snapshot,
    snapshot
  );
}

/** Text of a code block, kept up to date. */
export function useCodeSource(blockKey: NodeKey): string {
  return useEditorValue((editor) => readCodeSource(editor, blockKey));
}

/** Where a code block stands among the ones shown with it. */
export function useCodePart(blockKey: NodeKey): {
  index: number;
  count: number;
} {
  const [index, count] = useEditorValue((editor) => readPart(editor, blockKey))
    .split('/')
    .map(Number);
  return { index, count };
}
