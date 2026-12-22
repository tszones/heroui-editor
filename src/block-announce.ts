import { $isHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { $isTableNode } from '@lexical/table';
import { $getEditor, type LexicalEditor } from 'lexical';
import { $isColumns } from './block-columns.ts';
import { $blockTypeOf } from './block-convert.ts';
import { $selectionBlocks } from './block-range.ts';
import { blockSpecs } from './block-registry.ts';
import { $selectedBlocks } from './block-selection.ts';
import { $blockHolder, $heldBlocks, type BlockNode } from './block-tree.ts';
import { definedSpecs } from './defined-specs.ts';
import type { EditorMessages } from './editor-messages.tsx';
import { ImageNode } from './image-node.tsx';
import { formatMessage } from './message-format.ts';
import { $isSplitBlockNode, $splitLanes } from './split-block.ts';

const LONGEST_TEXT = 60;

/** What the menus call a block. */
export function $blockName(block: BlockNode, messages: EditorMessages): string {
  if ($isTableNode(block)) return messages.writing.table;
  if (block instanceof ImageNode) return messages.writing.image;
  if ($isHorizontalRuleNode(block)) return messages.commands.divider;
  if ($isColumns(block)) return messages.blocks.sideBySide;
  const spec =
    blockSpecs.find(({ id }) => id === $blockTypeOf(block)) ??
    blockSpecs.find(({ matches }) => matches(block)) ??
    definedSpecs($getEditor()).find(({ matches }) => matches(block));
  if (!spec) return messages.writing.anyBlock;
  return messages.blocks[spec.id] ?? spec.label;
}

function $blockText(block: BlockNode): string {
  const own = $isSplitBlockNode(block) ? $splitLanes(block)[0] : block;
  const text = own.getTextContent().replace(/\s+/g, ' ').trim();
  return text.length > LONGEST_TEXT ? `${text.slice(0, LONGEST_TEXT)}…` : text;
}

/** What a screen reader says once whole blocks are selected. */
export function selectionMessage(
  editor: LexicalEditor,
  messages: EditorMessages,
  locale: string
): string {
  return editor.read(() => {
    const blocks = $selectedBlocks();
    const { blockSelected, blocksSelected } = messages.writing;
    if (blocks.length === 0) return '';
    if (blocks.length > 1)
      return formatMessage(blocksSelected, { count: blocks.length }, locale);
    const name = $blockName(blocks[0], messages);
    const text = $blockText(blocks[0]);
    return [formatMessage(blockSelected, { block: name }), text]
      .filter(Boolean)
      .join(': ');
  });
}

/** What a screen reader says once blocks were moved. */
export function movedMessage(
  editor: LexicalEditor,
  messages: EditorMessages,
  locale: string
): string {
  return editor.getEditorState().read(() => {
    const [first] = $selectionBlocks();
    const holder = first && $blockHolder(first);
    if (!holder) return '';
    const siblings = $heldBlocks(holder);
    const position = siblings.findIndex((block) => block.is(first)) + 1;
    return formatMessage(
      messages.writing.blocksMoved,
      { position, count: siblings.length },
      locale
    );
  });
}
