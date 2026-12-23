import { $isListItemNode } from '@lexical/list';
import {
  $getNodeByKey,
  type EditorState,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { $blockName } from './block-announce.ts';
import { $blockAt, $parentBlock } from './block-around.ts';
import { $selectionBlocks } from './block-runs.ts';
import type { BlockNode } from './block-tree.ts';
import { $isTextBlock } from './block-type-of.ts';
import type { EditorMessages } from './editor-messages.tsx';

/** Names of the blocks among `keys`, without the blocks they hold. */
export function blockNames(
  state: EditorState,
  keys: NodeKey[],
  messages: EditorMessages,
  editor: LexicalEditor
): { all: number; named: string[] } {
  if (keys.length === 0) return { all: 0, named: [] };
  return state.read(
    () => {
      const blocks = keys.flatMap((key): BlockNode[] => {
        const node = $getNodeByKey(key);
        const block = node && $blockAt(node);
        return block?.is(node) ? [block] : [];
      });
      const known = new Set(blocks.map((block) => block.getKey()));
      const outer = blocks.filter((block) => {
        const parent = $parentBlock(block);
        return !parent || !known.has(parent.getKey());
      });
      return {
        all: outer.length,
        // New and gone paragraphs are part of writing.
        named: outer
          .filter((block) => !$isTextBlock(block) || $holdsLines(block))
          .map((block) => $blockName(block, messages)),
      };
    },
    { editor }
  );
}

/** Text that is a thing of its own, such as a code block. */
const $holdsLines = (block: BlockNode) => block.getType() === 'code';

interface Place {
  key: NodeKey;
  name: string;
  level: number | null;
}

/** The block with the caret, or the first of the selected ones. */
export function placeOf(
  state: EditorState,
  messages: EditorMessages,
  editor: LexicalEditor
): Place | null {
  return state.read(
    () => {
      const [block] = $selectionBlocks();
      if (!block) return null;
      return {
        key: block.getKey(),
        name: $blockName(block, messages),
        level: $isListItemNode(block) ? block.getIndent() + 1 : null,
      };
    },
    { editor }
  );
}
