import { defineExtension } from 'lexical';
import { type BlockId, setAllowedBlocks } from './block-access.ts';

/**
 * Remembers which blocks the host allows. It registers first, so later
 * extensions can ask. `block-limits-rules.ts` turns the others into text.
 */
export const blockLimitsExtension = defineExtension({
  name: '@heroui-editor/block-limits',
  config: { blocks: undefined as readonly BlockId[] | undefined },
  register: (editor, { blocks }) => {
    setAllowedBlocks(editor, blocks);
    return () => undefined;
  },
});
