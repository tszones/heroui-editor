import { $getNodeByKey, type LexicalEditor, type LexicalNode } from 'lexical';

/**
 * `setEditorState` runs every transform on the whole document. That is a saved
 * document being opened or an undo, never something a person just added. The
 * number is Lexical's own marker for it.
 */
const fullReconcile = 2;

export const isOpening = (editor: LexicalEditor): boolean =>
  editor._dirtyType === fullReconcile;

/** Reads a node as it was before this edit. Null for a new one. */
export function $savedNode<Value>(
  editor: LexicalEditor,
  node: LexicalNode,
  $read: (saved: LexicalNode) => Value
): Value | null {
  return editor.getEditorState().read(() => {
    const saved = $getNodeByKey(node.getKey());
    return saved && $read(saved);
  });
}

/** The node was in the document before this edit, for example a saved one. */
export const $isKept = (editor: LexicalEditor, node: LexicalNode): boolean =>
  isOpening(editor) || $savedNode(editor, node, () => true) === true;
