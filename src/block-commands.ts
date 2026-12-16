import {
  $getSelection,
  $isRangeSelection,
  $isRootOrShadowRoot,
  $isTextNode,
  FORMAT_TEXT_COMMAND,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';

import { blockSpecs, supportsBlock } from './block-registry.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { $insideSplitLane } from './split-block-keys.ts';

export function toggleInlineFormat(
  editor: LexicalEditor,
  format: InlineFormat
): void {
  if (editor.isEditable()) editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
}

/** Clear only the selected characters. Keep links and block structure intact. */
export function clearInlineFormatting(editor: LexicalEditor): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      if (!selection.isCollapsed()) {
        for (const node of selection.extract()) {
          if ($isTextNode(node)) node.setFormat(0).setStyle('');
        }
      }
      selection.setFormat(0);
      selection.setStyle('');
    },
    { tag: HISTORY_PUSH_TAG }
  );
}

/** Reads the block type that owns the current selection anchor. Must run inside `editor.read`. */
export function readBlockType(): BlockType {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return 'paragraph';

  const anchor = selection.anchor.getNode();
  const block = $isRootOrShadowRoot(anchor)
    ? anchor
    : anchor.getTopLevelElementOrThrow();

  for (const spec of blockSpecs) {
    if (spec.matches(block)) return spec.id;
  }
  return 'paragraph';
}

/**
 * Applies a block type to the current selection. The registry decides whether
 * the type goes through a Lexical command (lists) or a block transform.
 */
export function applyBlockType(editor: LexicalEditor, type: BlockType): void {
  const spec = blockSpecs.find((candidate) => candidate.id === type);
  if (!spec || !editor.isEditable() || !supportsBlock(editor, type)) return;
  // Converting a lane's text would replace the whole split block.
  if (editor.getEditorState().read($insideSplitLane)) return;

  if (spec.command) {
    editor.dispatchCommand(spec.command, undefined);
    return;
  }

  if (!spec.transform) return;
  editor.update(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return;
    spec.transform?.(selection);
  });
}
