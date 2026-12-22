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

export function insertImage(
  editor: LexicalEditor,
  image: NewImage,
  selection?: BaseSelection | null
) {
  if (!editor.isEditable()) return;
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
        insertImage(editor, image, request.selection);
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
