import {
  $addUpdateTag,
  $getRoot,
  $parseSerializedNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type SerializedEditorState,
  type SerializedLexicalNode,
} from 'lexical';
import {
  $insertDocumentBlock,
  $restoreBlockSelection,
} from './block-insert.ts';
import { $isEmptyDocument } from './empty-document.ts';

type SavedNode = SerializedLexicalNode & {
  children?: SavedNode[];
  $slots?: Record<string, SavedNode>;
};

function unknownType(editor: LexicalEditor, node: SavedNode): string | null {
  if (!editor._nodes.has(node.type)) return node.type;
  for (const child of [
    ...(node.children ?? []),
    ...Object.values(node.$slots ?? {}),
  ]) {
    const found = unknownType(editor, child);
    if (found) return found;
  }
  return null;
}

/** Fills an empty editor, or adds the blocks at the caret. One undo step. */
export function insertSavedDocument(
  editor: LexicalEditor,
  saved: SerializedEditorState | string
): void {
  const { root }: { root: SavedNode } =
    typeof saved === 'string' ? JSON.parse(saved) : saved;
  const blocks = root.children ?? [];
  // Before anything changes: a failed update would leave half a document.
  for (const block of blocks) {
    const type = unknownType(editor, block);
    if (type)
      throw new Error(`insertDocument: this editor has no "${type}" block.`);
  }
  if (!editor.isEditable() || blocks.length === 0) return;
  editor.update(() => {
    $addUpdateTag(HISTORY_PUSH_TAG);
    const [first, ...rest] = blocks.map((block) => $parseSerializedNode(block));
    if ($isEmptyDocument()) {
      $getRoot()
        .clear()
        .append(first, ...rest)
        .selectStart();
      return;
    }
    $restoreBlockSelection();
    $insertDocumentBlock(first);
    let last = first;
    for (const block of rest) last = last.insertAfter(block, false);
  });
}
