import { $isLinkNode, type LinkNode } from '@lexical/link';
import { createDOMRange } from '@lexical/selection';
import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  type BaseSelection,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';

export interface LinkSession {
  /** The link in the document, or null while adding one. */
  key: NodeKey | null;
  url: string;
  text: string;
  /** Text the new link goes on. */
  selection: BaseSelection | null;
  isEditing: boolean;
  /** Opened on purpose, so moving the pointer away leaves it open. */
  isPinned: boolean;
}

export function $linkAt(node: LexicalNode | null): LinkNode | null {
  let current = node;
  while (current) {
    if ($isLinkNode(current)) return current;
    current = current.getParent();
  }
  return null;
}

export function $readLink(
  key: NodeKey
): Pick<LinkSession, 'url' | 'text'> | null {
  const link = $getNodeByKey(key);
  return $isLinkNode(link)
    ? { url: link.getURL(), text: link.getTextContent() }
    : null;
}

export function $sessionFor(link: LinkNode, isPinned: boolean): LinkSession {
  return {
    key: link.getKey(),
    url: link.getURL(),
    text: link.getTextContent(),
    selection: null,
    isEditing: false,
    isPinned,
  };
}

/** The link around the caret, or a new one for the selected words. */
export function $sessionForSelection(): LinkSession | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const link = $linkAt(selection.anchor.getNode());
  if (link?.is($linkAt(selection.focus.getNode())))
    return { ...$sessionFor(link, true), isEditing: true };
  return {
    key: null,
    url: '',
    text: selection.getTextContent(),
    selection: selection.clone(),
    isEditing: true,
    isPinned: true,
  };
}

/** One line of a link that wraps: the one under the pointer, else the first. */
export function linkRect(
  editor: LexicalEditor,
  key: NodeKey,
  y: number | null
): DOMRect | null {
  const rects = editor.getElementByKey(key)?.getClientRects();
  if (!rects?.length) return null;
  const line =
    y === null
      ? undefined
      : [...rects].find((rect) => y >= rect.top - 2 && y <= rect.bottom + 2);
  return line ?? rects[0];
}

/** Where the caret is, for a link that has no words yet. */
export function caretRect(editor: LexicalEditor): DOMRect | null {
  return editor.read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return null;
    const { anchor } = selection;
    const node = anchor.getNode();
    const range = createDOMRange(
      editor,
      node,
      anchor.offset,
      node,
      anchor.offset
    );
    const [caret] = range?.getClientRects() ?? [];
    return (
      caret ??
      editor.getElementByKey(node.getKey())?.getBoundingClientRect() ??
      null
    );
  });
}
