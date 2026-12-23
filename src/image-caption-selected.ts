import {
  $getSelection,
  $getSlotFrame,
  $getSlotHost,
  $isRangeSelection,
  type BaseSelection,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import type { ImageNode } from './image-node.tsx';
import { $getCaption, $isImageNode } from './image-query.ts';

/** The image whose caption holds this node. */
export function $captionHost(node: LexicalNode): ImageNode | null {
  const frame = $getSlotFrame(node);
  const host = frame ? $getSlotHost(frame) : null;
  return $isImageNode(host) ? host : null;
}

/** The image whose caption the caret is in. */
export function $selectedCaption(
  selection: BaseSelection | null = $getSelection()
): { image: ImageNode; caption: ElementNode } | null {
  if (!$isRangeSelection(selection)) return null;
  const image = $captionHost(selection.anchor.getNode());
  const caption = image && $getCaption(image);
  return caption ? { image, caption } : null;
}
