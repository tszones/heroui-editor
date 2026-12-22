import { $copyNode, $isLineBreakNode, $isParagraphNode } from 'lexical';
import type { ImageNode } from './image-node.tsx';

/**
 * Lexical wraps every picture in a table cell from the web in a paragraph.
 * There it is no block, so its paragraph is split around it.
 */
export function $liftImage(image: ImageNode): void {
  const line = image.getParent();
  if (!$isParagraphNode(line)) return;
  // The image ends the line itself, so breaks next to it would add empty ones.
  for (const next of [image.getPreviousSibling(), image.getNextSibling()])
    if ($isLineBreakNode(next)) next.remove();
  const after = image.getNextSiblings();
  line.insertAfter(image);
  if (after.length > 0) image.insertAfter($copyNode(line).append(...after));
  if (line.isEmpty()) line.remove();
}
