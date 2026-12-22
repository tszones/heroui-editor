import {
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $setSelection,
  type ElementFormatType,
  type ElementNode,
  FORMAT_ELEMENT_COMMAND,
  INDENT_CONTENT_COMMAND,
  type LexicalEditor,
  OUTDENT_CONTENT_COMMAND,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { $standingBlock } from './block-tree.ts';
import { ensureSelection } from './ensure-selection.ts';

/** Block-level alignment. It lives on the element, not on the text run. */
export type BlockAlignment = 'start' | 'center' | 'end' | 'justify';

export const blockAlignments: readonly BlockAlignment[] = [
  'start',
  'center',
  'end',
  'justify',
];

export const alignmentLabels: Record<BlockAlignment, string> = {
  start: 'Align start',
  center: 'Align center',
  end: 'Align end',
  justify: 'Justify',
};

export interface BlockFormat {
  alignment: BlockAlignment | null;
  indent: number;
}

export function setBlockAlignment(
  editor: LexicalEditor,
  alignment: BlockAlignment | null
): void {
  if (!editor.isEditable()) return;
  ensureSelection(editor);
  editor.dispatchCommand(
    FORMAT_ELEMENT_COMMAND,
    (alignment ?? '') as ElementFormatType
  );
}

export function indentBlock(editor: LexicalEditor): void {
  if (!editor.isEditable()) return;
  ensureSelection(editor);
  editor.dispatchCommand(INDENT_CONTENT_COMMAND, undefined);
}

export function outdentBlock(editor: LexicalEditor): void {
  if (!editor.isEditable()) return;
  ensureSelection(editor);
  editor.dispatchCommand(OUTDENT_CONTENT_COMMAND, undefined);
  // At the margin nothing changes. Typing still goes on in the text.
  editor.update(() => $setSelection($getSelection()?.clone() ?? null), {
    tag: SKIP_SCROLL_INTO_VIEW_TAG,
  });
}

/** Reads alignment and indent from the block that owns the selection. */
export function $readBlockFormat(): BlockFormat {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return { alignment: null, indent: 0 };

  const anchor = selection.anchor.getNode();
  const block = $standingBlock(anchor);
  if (!$isElementNode(block)) return { alignment: null, indent: 0 };
  return readElementFormat(block);
}

function readElementFormat(block: ElementNode): BlockFormat {
  const format = block.getFormatType();
  return {
    alignment: blockAlignments.includes(format as BlockAlignment)
      ? (format as BlockAlignment)
      : null,
    indent: block.getIndent(),
  };
}
