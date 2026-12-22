import { $isLinkNode } from '@lexical/link';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getTableCellNodeFromLexicalNode } from '@lexical/table';
import {
  $getNearestNodeFromDOMNode,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { useCallback } from 'react';
import { useBlockMenuHost } from './block-menu-host.tsx';
import { $blockAt } from './block-tree.ts';
import { useImageInsertion } from './image-insert.tsx';
import { isLongPress } from './platform.ts';
import { useLatest } from './use-latest.ts';
import { useTableMenu } from './use-table-menu.tsx';

/** The block around a node and, on a link, that link. */
export function $menuTarget(
  node: LexicalNode | null
): { keys: NodeKey[]; link?: NodeKey } | null {
  const block = $blockAt(node);
  if (!node || !block) return null;
  const link = [node, ...node.getParents()].find($isLinkNode);
  return { keys: [block.getKey()], link: link?.getKey() };
}

const $cellAt = (node: LexicalNode | null) =>
  node && ($getTableCellNodeFromLexicalNode(node)?.getKey() ?? null);

/** The block menu at the pointer, in place of the browser's own menu. */
export function BlockContextMenu() {
  const [editor] = useLexicalComposerContext();
  const { openImage, imageDialog } = useImageInsertion(editor);
  const menu = useBlockMenuHost(editor, openImage);
  const cells = useTableMenu(editor);
  const open = useLatest((event: MouseEvent) => {
    // Holding a finger on a word selects it, and the phone shows Copy and Paste.
    if (isLongPress(event)) return;
    const element = event.target;
    if (event.shiftKey || !editor.isEditable() || !(element instanceof Element))
      return;
    if (element.closest('button, input, textarea, [data-code-header]')) return;
    const [target, cell] = editor.read(() => {
      const node = $getNearestNodeFromDOMNode(element);
      return [$menuTarget(node), $cellAt(node)] as const;
    });
    if (!target) return;
    event.preventDefault();
    const point = { left: event.clientX, top: event.clientY };
    if (cell && !target.link) cells.open({ kind: 'cells', cell, point });
    else menu.open({ ...target, point });
  });
  const listen = useCallback(
    (marker: HTMLElement | null) => {
      if (!marker) return;
      const onContextMenu = (event: MouseEvent) => open.current(event);
      return editor.registerRootListener((root) => {
        root?.addEventListener('contextmenu', onContextMenu);
        return () => root?.removeEventListener('contextmenu', onContextMenu);
      });
    },
    [editor, open]
  );
  return (
    <>
      <span ref={listen} hidden />
      {menu.element}
      {cells.element}
      {imageDialog}
    </>
  );
}
