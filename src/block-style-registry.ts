import { $dfsIterator } from '@lexical/utils';
import {
  $fullReconcile,
  $getRoot,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  type LexicalNode,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

import type {
  BlockStyle,
  BlockStyleOf,
  BlockStyles,
  StyledBlock,
} from './block-style-model.ts';
import { $styledBlockOf } from './block-style-node.ts';

/** Kept beside the editor, so rendering can reach it without React. */
const offers = new WeakMap<LexicalEditor, BlockStyles>();
const noStyles: BlockStyles = {};

export function offeredStyles(editor: LexicalEditor): BlockStyles {
  return offers.get(editor) ?? noStyles;
}

const isGroup = (style: BlockStyle) =>
  style.block === 'code' && style.group !== undefined;

/**
 * The style a block shows: the saved one when the host has it, else the first
 * one the host offers. Null means the built-in look. A style for several code
 * blocks is never a default, because it needs a group around them.
 */
export function findBlockStyle<Block extends StyledBlock>(
  styles: BlockStyles,
  block: Block,
  saved: string
): BlockStyleOf<Block> | null {
  const offered = (styles[block] ?? []) as readonly BlockStyleOf<Block>[];
  return (
    offered.find((style) => style.id === saved) ??
    offered.find((style) => !isGroup(style)) ??
    null
  );
}

/** Applies a new set of styles to the blocks already on screen. */
export function offerBlockStyles(
  editor: LexicalEditor,
  styles: BlockStyles | undefined,
  onRendered?: () => void
): void {
  offers.set(editor, styles ?? noStyles);
  const isEmpty = editor
    .getEditorState()
    .read(() => !$getRoot().getChildren().some($hasStyledBlock));
  if (isEmpty) return;
  // Renders everything again without an edit: no history, no moved caret.
  editor.update(() => $fullReconcile(), {
    onUpdate: onRendered,
    tag: [HISTORY_MERGE_TAG, SKIP_DOM_SELECTION_TAG, SKIP_SCROLL_INTO_VIEW_TAG],
  });
}

function $hasStyledBlock(node: LexicalNode): boolean {
  for (const { node: child } of $dfsIterator(node))
    if ($styledBlockOf(child)) return true;
  return false;
}
