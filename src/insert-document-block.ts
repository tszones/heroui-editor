import { $getSelection, type LexicalNode } from 'lexical';
import { $insertAboveEmptyLine, $insertBlock } from './block-split.ts';
import { $selectedCaption } from './image-caption-selected.ts';
import { $rowOf } from './image-row.ts';

/** Puts one new block at the selection, or below the image of a caption. */
export function $insertDocumentBlock(node: LexicalNode) {
  const selection = $getSelection();
  // A caption holds one line of text, so the block goes below its image.
  const inCaption = $selectedCaption(selection);
  if (inCaption) {
    $rowOf(inCaption.image).at(-1)?.insertAfter(node);
    return;
  }
  if (!$insertAboveEmptyLine(node)) $insertBlock(node);
}
