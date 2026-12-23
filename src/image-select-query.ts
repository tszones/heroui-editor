import { $getNodeByKey, type NodeKey } from 'lexical';
import type { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';

export function $getImageNode(key: NodeKey): ImageNode | null {
  const node = $getNodeByKey(key);
  return $isImageNode(node) ? node : null;
}
