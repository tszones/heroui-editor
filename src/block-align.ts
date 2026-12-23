import {
  type ElementFormatType,
  FORMAT_ELEMENT_COMMAND,
  type LexicalEditor,
} from 'lexical';
import type { BlockAlignment } from './block-format.ts';
import { ensureSelection } from './ensure-selection.ts';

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
