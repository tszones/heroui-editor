import { Label, Menu, Popover } from '@heroui/react';
import { $isLinkNode } from '@lexical/link';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createParagraphNode,
  $deepCopy,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getRoot,
  $isRootNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { Copy, Link2Off, Plus, Trash2 } from 'lucide-react';
import { type MouseEvent, useRef, useState } from 'react';
import { insertBlockAfter } from './block-insert.ts';
import { useEditorMessages } from './editor-messages.tsx';

interface Target {
  key: string;
  link?: string;
}

/** Shadow roots such as table cells belong to the surrounding document block. */
export function $targetBlock(node: LexicalNode | null): Target | null {
  if (!node || $isRootNode(node)) return null;
  const parents = node.getParents();
  const block = parents.at(-2) ?? node;
  if (!$isRootNode(block.getParent())) return null;
  const link = $isLinkNode(node) ? node : parents.find($isLinkNode);
  return { key: block.getKey(), link: link?.getKey() };
}

export function runBlockAction(
  editor: LexicalEditor,
  target: Target,
  action: string
) {
  if (!editor.isEditable()) return;
  if (action === 'insertBelow')
    return insertBlockAfter(editor, target.key, 'paragraph');
  editor.update(
    () => {
      const block = $getNodeByKey(target.key);
      if (!block || !$isRootNode(block.getParent())) return;
      if (action === 'duplicateBlock') {
        const copy = $deepCopy(block);
        block.insertAfter(copy);
        copy.selectEnd();
      } else if (action === 'deleteBlock') {
        const root = $getRoot();
        if (root.getChildrenSize() === 1)
          root.append($createParagraphNode()).selectEnd();
        block.remove();
      } else if (action === 'removeLink' && target.link) {
        const link = $getNodeByKey(target.link);
        if (!$isLinkNode(link) || $targetBlock(link)?.key !== target.key)
          return;
        for (const child of link.getChildren()) link.insertBefore(child);
        link.remove();
      }
    },
    { tag: HISTORY_PUSH_TAG }
  );
}

type Position = Target & { left: number; top: number };
const items = [
  ['removeLink', Link2Off],
  ['insertBelow', Plus],
  ['duplicateBlock', Copy],
  ['deleteBlock', Trash2],
] as const;

function BlockMenu({ target, close }: { target: Position; close: () => void }) {
  const [editor] = useLexicalComposerContext();
  const { writing } = useEditorMessages();
  const anchor = useRef<HTMLSpanElement>(null);
  return (
    <>
      <span
        ref={anchor}
        aria-hidden
        className="pointer-events-none fixed size-px"
        style={{ left: target.left, top: target.top }}
      />
      <Popover.Content
        data-editor-overlay=""
        triggerRef={anchor}
        isOpen
        placement="bottom start"
        offset={2}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <Menu
          aria-label={writing.blockActions}
          autoFocus="first"
          className="min-w-48"
          onAction={(key) => {
            close();
            runBlockAction(editor, target, String(key));
          }}
        >
          {items
            .filter(([id]) => id !== 'removeLink' || target.link)
            .map(([id, Icon]) => (
              <Menu.Item
                key={id}
                id={id}
                textValue={writing[id]}
                variant={id === 'deleteBlock' ? 'danger' : 'default'}
              >
                <Icon className="size-4" />
                <Label>{writing[id]}</Label>
              </Menu.Item>
            ))}
        </Menu>
      </Popover.Content>
    </>
  );
}

export function useBlockContextMenu() {
  const [editor] = useLexicalComposerContext();
  const [target, setTarget] = useState<Position | null>(null);
  const onContextMenu = (event: MouseEvent) => {
    const element = event.target;
    if (event.shiftKey || !editor.isEditable() || !(element instanceof Element))
      return;
    if (element.closest('button, input, textarea, [data-code-header]')) return;
    const node = editor.read(() =>
      $targetBlock($getNearestNodeFromDOMNode(element))
    );
    if (!node) return;
    event.preventDefault();
    setTarget({ ...node, left: event.clientX, top: event.clientY });
  };
  return {
    onContextMenu,
    menu: target && <BlockMenu target={target} close={() => setTarget(null)} />,
  };
}
