import type { DOMExportOutput } from 'lexical';
import type { exportBlock } from './block-html-export.ts';
import type { $exportBlockLook } from './block-style-html.ts';
import type { FootnoteNode } from './footnote-node.tsx';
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
  footnote?: (node: FootnoteNode) => DOMExportOutput;
  image?: typeof $exportImage;
  look?: typeof $exportBlockLook;
} = {};
