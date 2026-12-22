import { $createListItemNode, $isListItemNode } from '@lexical/list';
import {
  $createNodeSelection,
  $createParagraphNode,
  $getSelection,
  $setSelection,
  createCommand,
  type LexicalCommand,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type NodeSelection,
} from 'lexical';
import { $blockRange } from './block-range.ts';
import { $blocksByKey, $nestingItems, type BlockNode } from './block-tree.ts';
import { $insertNodesAt } from './paste-insert.ts';

// Lexical exports this class as a type only.
const LexicalNodeSelection = $createNodeSelection().constructor as new (
  keys: Set<NodeKey>
) => NodeSelection;

/**
 * Whole blocks, selected instead of text. It is part of the editor state, so
 * undo brings it back. A clicked image is a plain `NodeSelection`: there the
 * arrow keys keep moving the caret.
 */
export class BlockSelection extends LexicalNodeSelection {
  /** Where the selection started. Shift moves the other end. */
  readonly anchor: NodeKey;
  readonly head: NodeKey;

  constructor(keys: Set<NodeKey>, anchor: NodeKey, head: NodeKey) {
    super(keys);
    this.anchor = anchor;
    this.head = head;
  }

  override clone(): BlockSelection {
    return new BlockSelection(new Set(this._nodes), this.anchor, this.head);
  }

  /** Goes below the last block, at the same level. */
  override insertNodes(nodes: LexicalNode[]): void {
    const last = $blocksByKey(this._nodes).at(-1);
    if (!last) return;
    const isItem = $isListItemNode(last);
    const line = isItem ? $createListItemNode() : $createParagraphNode();
    const end = isItem ? ($nestingItems(last).at(-1) ?? last) : last;
    end.insertAfter(line, false);
    $insertNodesAt(nodes, line.select());
  }
}

/** Blocks an open menu acts on, or null once it closes. They get marked. */
export const MARK_BLOCKS_COMMAND: LexicalCommand<readonly NodeKey[] | null> =
  createCommand('MARK_BLOCKS_COMMAND');

export const $isBlockSelection = (value: unknown): value is BlockSelection =>
  value instanceof BlockSelection;

/** Selects blocks. The last one is where Shift goes on, unless told otherwise. */
export function $selectBlocks(
  blocks: BlockNode[],
  anchor: BlockNode | undefined = blocks[0],
  head: BlockNode | undefined = blocks[blocks.length - 1]
): void {
  if (!anchor || !head) return;
  const keys = new Set(blocks.map((block) => block.getKey()));
  const selection = new BlockSelection(keys, anchor.getKey(), head.getKey());
  selection.dirty = true;
  $setSelection(selection);
}

/** The selected blocks in reading order, or none while text is selected. */
export function $selectedBlocks(): BlockNode[] {
  const selection = $getSelection();
  return $isBlockSelection(selection) ? $blocksByKey(selection._nodes) : [];
}

/** Selects everything from where the selection started to `head`. */
export function $selectUpTo(head: BlockNode): void {
  const selection = $getSelection();
  const [start] = $isBlockSelection(selection)
    ? $blocksByKey([selection.anchor])
    : [];
  const anchor = start ?? head;
  $selectBlocks($blockRange(anchor, head), anchor, head);
}

/** Selects whole blocks, such as `selectBlocks(editor, [key])`. */
export function selectBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): void {
  if (!editor.isEditable()) return;
  editor.update(() => $selectBlocks($blocksByKey(keys)));
}

/** Keys of the selected blocks. Empty while text or nothing is selected. */
export function readBlockSelection(editor: LexicalEditor): NodeKey[] {
  return editor
    .getEditorState()
    .read(() => $selectedBlocks().map((block) => block.getKey()));
}

/** Ends the selection of blocks without going back to the text. */
export function clearBlockSelection(editor: LexicalEditor): void {
  const { _selection: selection } = editor.getEditorState();
  if ($isBlockSelection(selection)) editor.update(() => $setSelection(null));
}
