import { $getSelection, $isNodeSelection, type BaseSelection } from 'lexical';
import type { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';

/** The image, when one image and nothing else is selected. */
export function $selectedImage(
  selection: BaseSelection | null = $getSelection()
): ImageNode | null {
  if (!$isNodeSelection(selection)) return null;
  const nodes = selection.getNodes();
  return nodes.length === 1 && $isImageNode(nodes[0]) ? nodes[0] : null;
}
