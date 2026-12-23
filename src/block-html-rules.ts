import { exportBlock } from './block-html-export.ts';
import { $exportBlockLook } from './block-style-html.ts';
import { blockLookConversions } from './block-style-html-import.ts';
import { provideFootnoteHtml } from './footnote-html-rules.ts';
import { htmlReaders } from './html-readers.ts';
import { htmlWriters } from './html-writers.ts';
import { provideImageHtml } from './image-html-rules.ts';
import { finishCells } from './table-html.ts';

/** Call it before HTML is read or written in an editor that has every block. */
export function provideBlockHtml(): void {
  provideImageHtml();
  provideFootnoteHtml();
  htmlReaders.looks ??= blockLookConversions;
  htmlWriters.block = exportBlock;
  htmlWriters.cells = finishCells;
  htmlWriters.look = $exportBlockLook;
}
