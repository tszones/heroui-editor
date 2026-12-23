import { htmlReaders } from './html-readers.ts';
import { htmlWriters } from './html-writers.ts';
import { $exportImage } from './image-html.ts';
import { imageConversions } from './image-html-import.ts';
import { $createImageNode } from './image-node.tsx';

/** Call it before HTML is read or written in an editor that has images. */
export function provideImageHtml(): void {
  htmlReaders.images ??= imageConversions($createImageNode);
  htmlWriters.image = $exportImage;
}
