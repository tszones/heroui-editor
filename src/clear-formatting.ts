import { $isTableSelection } from '@lexical/table';
import {
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { $readSelectedBlocks } from './block-commands.ts';
import type { BlockType } from './blocks.ts';

/** Clear only the selected characters. Keep links and block structure intact. */
export function clearInlineFormatting(editor: LexicalEditor): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isTableSelection(selection)) {
        for (const node of selection.getNodes())
          if ($isTextNode(node)) node.setFormat(0).setStyle('');
        return;
      }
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

/** Reads the type of the first selected block. Must run inside `editor.read`. */
export function readBlockType(): BlockType {
  return $readSelectedBlocks().type;
}
