import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { laneIds } from './region-dom.ts';
import {
  $createSplitLaneNode,
  $splitLanes,
  SplitBlockNode,
  SplitLaneNode,
} from './split-block.ts';
import { $keepLines } from './split-lane-lines.ts';

/** Every lane is there and holds blocks, wherever the document came from. */
export function registerLanes(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(SplitBlockNode, (block) => {
      const lanes = $splitLanes(block);
      const expected = laneIds.slice(0, block.getLaneCount());
      for (const [index, id] of expected.entries()) {
        if (lanes.some((lane) => lane.__lane === id)) continue;
        block.splice(index, 0, [$createSplitLaneNode(id)]);
      }
    }),
    editor.registerNodeTransform(SplitLaneNode, $keepLines)
  );
}
