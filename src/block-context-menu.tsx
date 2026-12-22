import { $isLinkNode } from '@lexical/link';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $getNearestNodeFromDOMNode,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import type { MouseEvent } from 'react';
import { useBlockMenuHost } from './block-menu-host.tsx';
import { $blockAt } from './block-tree.ts';
import { useImageInsertion } from './image-insert.tsx';
import { isLongPress } from './platform.ts';

/** The block around a node and, on a link, that link. */
export function $menuTarget(
  node: LexicalNode | null
): { keys: NodeKey[]; link?: NodeKey } | null {
  const block = $blockAt(node);
  if (!node || !block) return null;
  const link = [node, ...node.getParents()].find($isLinkNode);
  return { keys: [block.getKey()], link: link?.getKey() };
}

/** The block menu at the pointer, in place of the browser's own menu. */
export function useBlockContextMenu() {
  const [editor] = useLexicalComposerContext();
  const { openImage, imageDialog } = useImageInsertion(editor);
  const menu = useBlockMenuHost(editor, openImage);
  const onContextMenu = (event: MouseEvent) => {
    // Holding a finger on a word selects it, and the phone shows Copy and Paste.
    if (isLongPress(event.nativeEvent)) return;
    const element = event.target;
    if (event.shiftKey || !editor.isEditable() || !(element instanceof Element))
      return;
    if (element.closest('button, input, textarea, [data-code-header]')) return;
    const target = editor.read(() =>
      $menuTarget($getNearestNodeFromDOMNode(element))
    );
    if (!target) return;
    event.preventDefault();
    menu.open({
      ...target,
      point: { left: event.clientX, top: event.clientY },
    });
  };
  return {
    onContextMenu,
    menu: (
      <>
        {menu.element}
        {imageDialog}
      </>
    ),
  };
}
