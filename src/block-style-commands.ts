import { $isCodeNode, type CodeNode } from '@lexical/code';
import {
  $getNodeByKey,
  $getSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { $selectBlocks } from './block-selection.ts';
import type { BlockSwitch, CodeGroupStyle } from './block-style-model.ts';
import { $styledBlockOf } from './block-style-node.ts';
import { offeredStyles } from './block-style-registry.ts';
import { $readBlockLook, $writeBlockLook } from './block-style-state.ts';
import { $blocksByKey, type BlockNode } from './block-tree.ts';
import { $addCodePart } from './code-group-add.ts';
import {
  $codeHost,
  $codeParts,
  $createCodeGroupNode,
  $isCodeGroupNode,
} from './code-group-node.ts';
import { $isBlockSelection, $selectedBlocks } from './selected-blocks.ts';
import { $readSideHeader, $setSideHeader } from './table-side-header.ts';

/**
 * One change to one block. It is a single undo step, and the panel keeps focus
 * because the text selection is left alone.
 */
function changeBlock(
  editor: LexicalEditor,
  key: NodeKey,
  $change: (node: LexicalNode) => void
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (node && $styledBlockOf(node)) $change($codeHost(node));
    },
    {
      tag: [
        HISTORY_PUSH_TAG,
        SKIP_DOM_SELECTION_TAG,
        SKIP_SCROLL_INTO_VIEW_TAG,
      ],
    }
  );
}

/** A selected block stays selected when another one takes its place. */
function $keepSelected(from: LexicalNode, to: BlockNode): void {
  const selection = $getSelection();
  if (!($isBlockSelection(selection) && selection.has(from.getKey()))) return;
  const swap = (block: BlockNode) => (block.is(from) ? to : block);
  const [anchor] = $blocksByKey([selection.anchor]);
  const [head] = $blocksByKey([selection.head]);
  $selectBlocks($selectedBlocks().map(swap), swap(anchor), swap(head));
}

/** Puts a lone code block in a group, or fills a group that is too short. */
function $useGroup(host: LexicalNode, { size = 1 }: CodeGroupStyle) {
  let group = host;
  if (!$isCodeGroupNode(group)) {
    if (!$isCodeNode(host)) return host;
    const created = $createCodeGroupNode();
    $keepSelected(host, created);
    group = created;
    $writeBlockLook(group, { ...$readBlockLook(host), caption: '' });
    $writeBlockLook(host, { style: '', options: {} });
    host.insertBefore(group);
    if ($isCodeGroupNode(group)) group.append(host);
  }
  if ($isCodeGroupNode(group))
    while ($codeParts(group).length < size) $addCodePart(group);
  return group;
}

const isBlank = (part: CodeNode) =>
  part.getTextContent() === '' && $readBlockLook(part).caption === '';

/** Drops parts nobody wrote in, and the group itself when one part is left. */
function $leaveGroup(host: LexicalNode): LexicalNode {
  if (!$isCodeGroupNode(host)) return host;
  for (const part of $codeParts(host).slice(1))
    if (isBlank(part)) part.remove();
  const [only, ...rest] = $codeParts(host);
  if (!only || rest.length) return host;
  const { style, options } = $readBlockLook(host);
  $writeBlockLook(only, { style, options });
  $keepSelected(host, only);
  host.insertBefore(only);
  host.remove();
  return only;
}

/** Changes the look of one block. The text, caret and scroll position stay. */
export function setBlockStyle(
  editor: LexicalEditor,
  key: NodeKey,
  id: string
): void {
  changeBlock(editor, key, (node) => {
    const block = $styledBlockOf(node);
    if (!block || $readBlockLook(node).style === id) return;
    let host = node;
    if (block === 'code') {
      const style = offeredStyles(editor).code?.find((item) => item.id === id);
      host = style?.group ? $useGroup(node, style.group) : $leaveGroup(node);
    }
    $writeBlockLook(host, { style: id });
  });
}

/** Turns one switch of one block on or off. */
export function setBlockSwitch(
  editor: LexicalEditor,
  key: NodeKey,
  option: BlockSwitch,
  value: boolean
): void {
  changeBlock(editor, key, (node) => {
    if (option === 'sideHeader') {
      if ($readSideHeader(node) !== value) $setSideHeader(node, value);
      return;
    }
    const { options } = $readBlockLook(node);
    if (options[option] === value) return;
    $writeBlockLook(node, { options: { ...options, [option]: value } });
  });
}

/** File name, table title or attribution. An empty text removes it. */
export function setBlockCaption(
  editor: LexicalEditor,
  key: NodeKey,
  caption: string
): void {
  if (!editor.isEditable()) return;
  const text = caption.trim();
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (node && $readBlockLook(node).caption !== text)
        $writeBlockLook(node, { caption: text });
    },
    { tag: [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG] }
  );
}
