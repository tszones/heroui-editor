import {
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { createContext, useCallback, useContext, useState } from 'react';
import {
  $insertDocumentBlock,
  $restoreBlockSelection,
} from './block-insert.ts';
import { type SelectionOptions, selectionFrom } from './deprecation.ts';
import { insertImageFile } from './image-files.ts';
import { $createImageNode } from './image-node.tsx';
import type { NewImage } from './image-source.ts';
import { captureSelection } from './link-url.ts';
import { ImageDialog } from './panels-on-demand.tsx';

/** False when the host replaced the built-in image node. */
export const BuiltInImageContext = createContext(true);

export function useBuiltInImage() {
  return useContext(BuiltInImageContext);
}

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

export function useImageInsertion(editor: LexicalEditor) {
  const [request, setRequest] = useState<{
    selection: BaseSelection | null;
  } | null>(null);
  const openImage = useCallback(
    (selection = captureSelection(editor)) => {
      if (editor.isEditable()) setRequest({ selection });
    },
    [editor]
  );
  // Return to the new caret as the modal releases its focus scope.
  const returnFocus = () =>
    requestAnimationFrame(() => {
      if (editor.isEditable()) editor.focus();
    });
  const imageDialog = request ? (
    <ImageDialog
      onApply={(image) => {
        insertImage(editor, image, { selection: request.selection });
        returnFocus();
      }}
      onFile={(file, altText) => {
        insertImageFile(editor, file, altText, request.selection);
        returnFocus();
      }}
      onClose={() => setRequest(null)}
    />
  ) : null;
  return { openImage, imageDialog };
}
