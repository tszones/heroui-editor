import { $isHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { $isTableNode } from '@lexical/table';
import {
  $getEditor,
  $getSelection,
  $isNodeSelection,
  type LexicalEditor,
} from 'lexical';
import { FeedbackNode } from './annotation-nodes.tsx';
import { $blockHolder } from './block-around.ts';
import { $isColumns } from './block-columns.ts';
import { blockSpecs } from './block-registry.ts';
import { $selectionBlocks } from './block-runs.ts';
import { $heldBlocks, type BlockNode } from './block-tree.ts';
import { $blockTypeOf } from './block-type-of.ts';
import { definedSpecs } from './defined-specs.ts';
import type { CurrentMessages } from './editor-messages.tsx';
import { ImageNode } from './image-node.tsx';
import { formatMessage } from './message-format.ts';
import { $selectedBlocks } from './selected-blocks.ts';
import { $isSplitBlockNode, $splitLanes } from './split-block.ts';

const LONGEST_TEXT = 60;

/** Blocks that hold no text have a view of their own and no block type. */
function viewName(
  block: BlockNode,
  { writing, blocks }: CurrentMessages
): string | undefined {
  if (block instanceof FeedbackNode) return writing[block.__data.kind];
  const names: Record<string, string> = {
    equation: writing.equation,
    'media-embed': writing.embed,
    video: blocks.video,
    attachment: blocks.file,
  };
  return names[block.getType()];
}

/** What the menus call a block. */
export function $blockName(
  block: BlockNode,
  messages: CurrentMessages
): string {
  if ($isTableNode(block)) return messages.writing.table;
  if (block instanceof ImageNode) return messages.writing.image;
  if ($isHorizontalRuleNode(block)) return messages.commands.divider;
  if ($isColumns(block)) return messages.blocks.sideBySide;
  const spec =
    blockSpecs.find(({ id }) => id === $blockTypeOf(block)) ??
    blockSpecs.find(({ matches }) => matches(block)) ??
    definedSpecs($getEditor()).find(({ matches }) => matches(block));
  if (!spec) return viewName(block, messages) ?? messages.writing.anyBlock;
  return messages.blocks[spec.id] ?? spec.label;
}

function $blockText(block: BlockNode): string {
  const own = $isSplitBlockNode(block) ? $splitLanes(block)[0] : block;
  const words = own instanceof ImageNode ? own.__altText : own.getTextContent();
  const text = words.replace(/\s+/g, ' ').trim();
  return text.length > LONGEST_TEXT ? `${text.slice(0, LONGEST_TEXT)}…` : text;
}

/** What a screen reader says once whole blocks are selected. */
export function selectionMessage(
  editor: LexicalEditor,
  messages: CurrentMessages,
  locale: string
): string {
  return editor.getEditorState().read(
    () => {
      const selection = $getSelection();
      // An arrow key can land on an image, which a screen reader cannot tell.
      const blocks = $isNodeSelection(selection)
        ? $selectionBlocks().filter((block) => selection.has(block.getKey()))
        : $selectedBlocks();
      const { blockSelected, blocksSelected } = messages.writing;
      if (blocks.length === 0) return '';
      if (blocks.length > 1)
        return formatMessage(blocksSelected, { count: blocks.length }, locale);
      const name = $blockName(blocks[0], messages);
      const text = $blockText(blocks[0]);
      return [formatMessage(blockSelected, { block: name }), text]
        .filter(Boolean)
        .join(': ');
      // The name of a described block comes from the editor.
    },
    { editor }
  );
}

/** What a screen reader says once blocks were moved. */
export function movedMessage(
  editor: LexicalEditor,
  messages: CurrentMessages,
  locale: string
): string {
  return editor.getEditorState().read(
    () => {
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
    },
    { editor }
  );
}
