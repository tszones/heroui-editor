import {
  $getNearestNodeFromDOMNode,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { $isImageNode } from './image-query.ts';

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
