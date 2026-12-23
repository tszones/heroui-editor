import { $createLinkNode, $isLinkNode, LinkNode } from '@lexical/link';
import { mergeRegister } from '@lexical/utils';
import {
  $copyNode,
  $getSelection,
  $hasUpdateTag,
  $isRangeSelection,
  type LexicalEditor,
  TextNode,
} from 'lexical';

import { registerLateTransform } from './late-transform.ts';
import { $isCodeBlock, isWebUrl, LINK_REMOVED_TAG } from './link-url.ts';

/**
 * A web address the writer just closed with a space. Matching the space keeps
 * the link from appearing while the address is still being typed.
 */
const CLOSED_URL = /(?:^|\s)(https?:\/\/[^\s<>"'`]+)\s$/;

/**
 * Turns a typed address into a link once the writer moves past it. Pasting is
 * handled separately so a pasted URL keeps its own behavior.
 */
function $autoLinkTypedUrl(node: TextNode): void {
  if ($hasUpdateTag(LINK_REMOVED_TAG)) return;
  if (!node.isSimpleText() || node.hasFormat('code')) return;
  if (node.getStyle() !== '') return;

  const text = node.getTextContent();
  const match = CLOSED_URL.exec(text);
  if (!match) return;

  const url = match[1];
  // Prose punctuation stays punctuation: "read https://a.example," is not a link.
  if (/[.,;:!?]$/.test(url)) return;
  if (!isWebUrl(url)) return;

  const parent = node.getParent();
  if ($isLinkNode(parent) || $isCodeBlock(parent)) return;

  const urlEnd = text.length - 1;
  const urlStart = urlEnd - url.length;
  const selection = $getSelection();
  const atEnd =
    $isRangeSelection(selection) &&
    selection.isCollapsed() &&
    selection.anchor.getNode() === node &&
    selection.anchor.offset === text.length;

  // Split only when there is text before the address. Passing 0 to splitText
  // returns no leading piece, so indexing the pieces would drop the match.
  const after = urlStart > 0 ? node.splitText(urlStart)[1] : node;
  if (!after) return;
  const [urlNode, tail] = after.splitText(url.length);
  if (!urlNode || !tail) return;

  const link = $createLinkNode(url);
  urlNode.insertBefore(link);
  link.append(urlNode);
  // Keep the caret where typing left it: after the closing space, not before it.
  if (atEnd) tail.select(tail.getTextContentSize(), tail.getTextContentSize());
}

/**
 * A link holds words. Linking a selection that runs across a block picture or
 * a formula would put that block inside the link, so it moves out again.
 */
function $keepBlocksOut(link: LinkNode): void {
  const children = link.getChildren();
  if (children.every((child) => child.isInline())) return;
  let words: LinkNode | null = null;
  for (const child of children) {
    if (!child.isInline()) {
      link.insertBefore(child);
      words = null;
      continue;
    }
    if (!words) {
      words = $copyNode(link);
      link.insertBefore(words);
    }
    words.append(child);
  }
  link.remove();
}

export function registerAutoLink(editor: LexicalEditor): () => void {
  return mergeRegister(
    registerLateTransform(editor, TextNode, $autoLinkTypedUrl),
    registerLateTransform(editor, LinkNode, $keepBlocksOut)
  );
}
