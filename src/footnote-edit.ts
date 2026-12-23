import { $getNodeByKey, type LexicalEditor, type NodeKey } from 'lexical';
import { $isFootnoteNode } from './footnote-node.tsx';

export function updateFootnoteNote(
  editor: LexicalEditor,
  key: NodeKey,
  note: string
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if ($isFootnoteNode(node)) node.setNote(note);
    },
    { discrete: true, tag: 'footnote-note' }
  );
}

export function removeFootnote(editor: LexicalEditor, key: NodeKey): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (!$isFootnoteNode(node)) return;
      node.selectNext(0, 0);
      node.remove();
    },
    { discrete: true, tag: 'footnote-remove' }
  );
}
