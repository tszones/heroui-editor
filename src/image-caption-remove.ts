import { $removeSlot } from 'lexical';
import type { ImageNode } from './image-node.tsx';
import { $getCaption, captionSlot } from './image-query.ts';

export function $removeCaption(image: ImageNode): void {
  if ($getCaption(image)) $removeSlot(image, captionSlot);
}
