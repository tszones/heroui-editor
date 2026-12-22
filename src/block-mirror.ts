import type { Box } from './block-boxes.ts';
import type { MeasuredBlock } from './block-snapshot.ts';

/** Lets right-to-left text use the same left-to-right rules. */
export const mirrorBox = (box: Box): Box => ({
  ...box,
  left: -box.right,
  right: -box.left,
});

export const mirror = (block: MeasuredBlock): MeasuredBlock => ({
  ...block,
  box: mirrorBox(block.box),
  inner: block.inner.map(mirror),
  lanes: block.lanes.map((lane) => ({
    ...lane,
    box: mirrorBox(lane.box),
    blocks: lane.blocks.map(mirror),
  })),
});
