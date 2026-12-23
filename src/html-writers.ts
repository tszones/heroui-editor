import type { exportBlock } from './block-html-export.ts';
import type { $exportBlockLook } from './block-style-html.ts';
import type { $exportImage } from './image-html.ts';
import type { finishCells } from './table-html.ts';

/**
 * How blocks are written as HTML. Like the reading, it comes with the code
 * that copies and exports, see `block-html-rules.ts`. Until then every block
 * writes its plain element, which keeps the text and the saved fields.
 */
export const htmlWriters: {
  block?: typeof exportBlock;
  cells?: typeof finishCells;
  image?: typeof $exportImage;
  look?: typeof $exportBlockLook;
} = {};
