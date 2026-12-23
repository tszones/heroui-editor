import {
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import {
  $insertDocumentBlock,
  $restoreBlockSelection,
} from './block-insert.ts';
import { type SelectionOptions, selectionFrom } from './deprecation.ts';
import { $createImageNode } from './image-node.tsx';
import type { NewImage } from './image-source.ts';

/** Inserts an image that is stored already, at the caret or after its block. */
export function insertImage(
  editor: LexicalEditor,
  image: NewImage,
  options?: SelectionOptions
): void;
/** @deprecated Pass `{ selection }`. */
export function insertImage(
  editor: LexicalEditor,
  image: NewImage,
  selection: BaseSelection | null
): void;
export function insertImage(
  editor: LexicalEditor,
  image: NewImage,
  options?: SelectionOptions | BaseSelection | null
): void {
  if (!editor.isEditable()) return;
  const selection = selectionFrom('insertImage', options);
  editor.update(
    () => {
      $restoreBlockSelection(selection);
      $insertDocumentBlock($createImageNode(image));
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
