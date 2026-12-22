import {
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getSelection,
  $getSlot,
  $getSlotFrame,
  $getSlotHost,
  $isElementNode,
  $isNodeSelection,
  $isRangeSelection,
  type BaseSelection,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import type { ImageNode } from './image-node.tsx';

export const captionSlot = 'caption';

/** False for an image node the host supplies: it has its own fields. */
export function $isImageNode(
  node: LexicalNode | null | undefined
): node is ImageNode {
  return node?.getType() === 'image' && 'setImage' in node;
}

export function $getImageNode(key: NodeKey): ImageNode | null {
  const node = $getNodeByKey(key);
  return $isImageNode(node) ? node : null;
}

export function $getCaption(node: LexicalNode): ElementNode | null {
  const caption = $isImageNode(node) ? $getSlot(node, captionSlot) : null;
  return $isElementNode(caption) ? caption : null;
}

/** The image whose picture is at this place of the page. */
export function readPicture(
  editor: LexicalEditor,
  target: EventTarget | null
): NodeKey | null {
  const picture = target instanceof Element && target.closest('figure img');
  if (!picture) return null;
  return editor.read(() => {
    const node = $getNearestNodeFromDOMNode(picture);
    return $isImageNode(node) ? node.getKey() : null;
  });
}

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

/** The image, when one image and nothing else is selected. */
export function $selectedImage(
  selection: BaseSelection | null = $getSelection()
): ImageNode | null {
  if (!$isNodeSelection(selection)) return null;
  const nodes = selection.getNodes();
  return nodes.length === 1 && $isImageNode(nodes[0]) ? nodes[0] : null;
}
