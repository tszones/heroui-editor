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
import { applyLink, normalizeUrl } from './link-url.ts';
import { $unwrapElement } from './selection-text.ts';

function $editLink(key: NodeKey, url: string, text: string) {
  const link = $getNodeByKey(key);
  if (!$isLinkNode(link)) return;
  link.setURL(url);
  if (text && text !== link.getTextContent()) {
    const first = link.getFirstDescendant();
    const words = $createTextNode(text);
    if ($isTextNode(first))
      words.setFormat(first.getFormat()).setStyle(first.getStyle());
    link.clear().append(words);
  }
  link.selectEnd();
}

/** Writes the edited or new link in one undo step. False for an unsafe URL. */
export function saveLink(
  editor: LexicalEditor,
  { key, selection, text: before }: LinkSession,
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
    applyLink(editor, url, selection);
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
    { discrete: true, tag: HISTORY_PUSH_TAG }
  );
}
