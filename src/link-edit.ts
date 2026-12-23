import { $createLinkNode, $isLinkNode } from '@lexical/link';
import {
  $createTextNode,
  $getNodeByKey,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import type { LinkSession } from './link-session.ts';
import { LINK_REMOVED_TAG, normalizeUrl, setLink } from './link-url.ts';
import { $unwrapElement } from './selection-text.ts';

function $editLink(key: NodeKey, url: string, text: string) {
  const link = $getNodeByKey(key);
  if (!$isLinkNode(link)) return;
  link.setURL(url);
  const before = link.getTextContent();
  if (text && text !== before.trim()) {
    const first = link.getFirstDescendant();
    // The panel shows the words without the spaces around them.
    const [start] = /^\s*/.exec(before) ?? [''];
    const [end] = /\s*$/.exec(before) ?? [''];
    const words = $createTextNode(start + text + end);
    if ($isTextNode(first))
      words.setFormat(first.getFormat()).setStyle(first.getStyle());
    // A link that is empty for a moment leaves the document.
    link.splice(0, link.getChildrenSize(), [words]);
  }
  link.selectEnd();
}

/** Writes the edited or new link in one undo step. False for an unsafe URL. */
export function saveLink(
  editor: LexicalEditor,
  {
    key,
    selection,
    text: before,
  }: Pick<LinkSession, 'key' | 'selection' | 'text'>,
  value: string,
  text: string
): boolean {
  const url = normalizeUrl(value);
  if (!url || !editor.isEditable()) return false;
  const words = text.trim();
  const options = { discrete: true, tag: HISTORY_PUSH_TAG } as const;
  if (key) {
    editor.update(() => $editLink(key, url, words), options);
    return true;
  }
  if (!$isRangeSelection(selection)) return false;
  if (before && (!words || words === before.trim())) {
    setLink(editor, url, { selection });
    return true;
  }
  editor.update(() => {
    const target = selection.clone();
    $setSelection(target);
    const link = $createLinkNode(url).append(
      $createTextNode(words || value.trim()).setFormat(target.format)
    );
    target.insertNodes([link]);
    link.selectEnd();
  }, options);
  return true;
}

export function removeLink(editor: LexicalEditor, key: NodeKey) {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const link = $getNodeByKey(key);
      if ($isLinkNode(link)) $unwrapElement(link);
    },
    { discrete: true, tag: [HISTORY_PUSH_TAG, LINK_REMOVED_TAG] }
  );
}
