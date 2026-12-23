import { CodeNode } from '@lexical/code';
import { $isListNode, ListNode, type ListType } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import {
  $isHeadingNode,
  HeadingNode,
  type HeadingTagType,
  QuoteNode,
} from '@lexical/rich-text';
import { TableNode } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isRootNode,
  HISTORY_MERGE_TAG,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { FeedbackNode, RubyNode } from './annotation-nodes.tsx';
import { hasBlockLimits, isBlockAllowed } from './block-access.ts';
import { $asParagraphs, $blockId } from './block-limits-text.ts';
import { CalloutNode } from './callout-node.ts';
import { CodeGroupNode } from './code-group-node.ts';
import { EmbedNode } from './embed-node.tsx';
import { EquationNode } from './equation-node.tsx';
import { FileNode } from './file-node.tsx';
import { ImageNode } from './image-node.tsx';
import { registerLateTransform } from './late-transform.ts';
import { $savedNode, isOpening } from './node-before.ts';
import { PullQuoteNode } from './pull-quote-node.ts';
import { SplitBlockNode } from './split-block.ts';
import { VideoNode } from './video-node.tsx';

const limited: Klass<LexicalNode>[] = [
  HeadingNode,
  QuoteNode,
  PullQuoteNode,
  CodeGroupNode,
  CodeNode,
  CalloutNode,
  ListNode,
  TableNode,
  HorizontalRuleNode,
  ImageNode,
  VideoNode,
  FileNode,
  SplitBlockNode,
  EmbedNode,
  EquationNode,
  FeedbackNode,
  RubyNode,
];

/** The block was in the document before this edit, for example a saved one. */
function $isKept(editor: LexicalEditor, node: LexicalNode, id: string) {
  if (isOpening(editor)) return true;
  return $savedNode(editor, node, $blockId) === id;
}

/** Prefer a smaller heading, then a larger one. */
function nearestHeading(editor: LexicalEditor, tag: HeadingTagType) {
  const level = Number(tag[1]);
  const levels = [1, 2, 3, 4, 5, 6]
    .filter((candidate) => isBlockAllowed(editor, 'h' + candidate))
    .sort(
      (a, b) =>
        Number(a < level) - Number(b < level) ||
        Math.abs(a - level) - Math.abs(b - level)
    );
  return levels.length > 0 ? (`h${levels[0]}` as HeadingTagType) : null;
}

const listTypes: readonly ListType[] = ['bullet', 'number', 'check'];

/** Keep a heading or a list when the host allows another kind of it. */
function $switchKind(editor: LexicalEditor, node: LexicalNode): boolean {
  if ($isHeadingNode(node)) {
    const tag = nearestHeading(editor, node.getTag());
    if (tag) node.setTag(tag);
    return tag !== null;
  }
  if ($isListNode(node)) {
    const type = listTypes.find((id) => isBlockAllowed(editor, id));
    if (type) node.setListType(type);
    return type !== undefined;
  }
  return false;
}

function $replaceWithText(editor: LexicalEditor, node: LexicalNode) {
  const parent = node.getParent();
  if (node.isInline()) {
    node.replace($createTextNode(node.getTextContent()));
    return;
  }
  const selection = $getSelection();
  const caretInside =
    $isRangeSelection(selection) &&
    [selection.anchor, selection.focus].some(
      (point) =>
        point.type === 'element' &&
        (point.getNode().is(node) || node.isParentOf(point.getNode()))
    );
  const blocks = $asParagraphs(editor, node);
  const isOnlyBlock = $isRootNode(parent) && parent.getChildrenSize() === 1;
  if (blocks.length === 0 && (isOnlyBlock || caretInside))
    blocks.push($createParagraphNode());
  for (const block of blocks) node.insertBefore(block, false);
  node.remove();
  const last = blocks.at(-1);
  if (caretInside && $isElementNode(last)) last.selectEnd();
}

/**
 * Turns blocks the host did not allow into text as they are created, whether by
 * typing, pasting, dropping or a command. Blocks that were already in the
 * document stay, so narrowing the list never rewrites saved content. `added`
 * came in while these rules were still being downloaded.
 */
export function registerBlockLimits(
  editor: LexicalEditor,
  added: ReadonlySet<NodeKey>
): () => void {
  if (!hasBlockLimits(editor)) return () => {};
  const $limit = (node: LexicalNode) => {
    const id = $blockId(node);
    if (isBlockAllowed(editor, id)) return;
    if (!added.has(node.getKey()) && $isKept(editor, node, id)) return;
    if (!$switchKind(editor, node)) $replaceWithText(editor, node);
  };
  const stop = mergeRegister(
    ...limited
      .filter((klass) => editor.hasNodes([klass]))
      .map((klass) => registerLateTransform(editor, klass, $limit))
  );
  const $limitAdded = () => {
    for (const key of added) $getNodeByKey(key)?.markDirty();
  };
  if (added.size > 0) editor.update($limitAdded, { tag: HISTORY_MERGE_TAG });
  return stop;
}
