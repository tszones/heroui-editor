import type { Box } from './block-boxes.ts';
import type { MeasuredBlock } from './block-snapshot.ts';

/** Lets right-to-left text use the same left-to-right rules. */
export const mirrorBox = (box: Box): Box => ({
  ...box,
  left: -box.right,
  right: -box.left,
});

/** The same block in a page that runs the other way. */
export const mirror = (block: MeasuredBlock): MeasuredBlock => ({
  ...block,
  box: mirrorBox(block.box),
  image: block.image && {
    ...block.image,
    picture: mirrorBox(block.image.picture),
  },
  inner: block.inner.map(mirror),
  lanes: block.lanes.map((lane) => ({
    ...lane,
    box: mirrorBox(lane.box),
    blocks: lane.blocks.map(mirror),
  })),
});
