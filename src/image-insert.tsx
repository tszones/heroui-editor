import { DRAG_DROP_PASTE } from '@lexical/rich-text';
import { eventFiles, mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  type BaseSelection,
  COMMAND_PRIORITY_LOW,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  PASTE_COMMAND,
} from 'lexical';
import { createContext, useCallback, useContext, useState } from 'react';
import {
  $insertDocumentBlock,
  $restoreBlockSelection,
} from './block-insert.ts';
import { ImageDialog } from './image-dialog.tsx';
import { $createImageNode } from './image-node.tsx';
import type { EditorImage } from './image-source.ts';
import { captureSelection } from './link-url.ts';

/** False when the host replaced the built-in image node. */
export const BuiltInImageContext = createContext(true);

export function useBuiltInImage() {
  return useContext(BuiltInImageContext);
}

export function insertImage(
  editor: LexicalEditor,
  image: EditorImage,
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
    file?: File;
  } | null>(null);
  const openImage = useCallback(
    (selection = captureSelection(editor), file?: File) => {
      if (editor.isEditable()) setRequest({ selection, file });
    },
    [editor]
  );
  const imageDialog = request ? (
    <ImageDialog
      initialFile={request.file}
      onApply={(image) => {
        insertImage(editor, image, request.selection);
        // Return to the new caret as the modal releases its focus scope.
        requestAnimationFrame(() => {
          if (editor.isEditable()) editor.focus();
        });
      }}
      onClose={() => setRequest(null)}
    />
  ) : null;
  return { openImage, imageDialog };
}

/** Accept one image file. Leave rich clipboard content to Lexical's importer. */
export function registerImageFiles(
  editor: LexicalEditor,
  openImage: (selection: BaseSelection | null, file: File) => void
) {
  const accept = (files: File[]) => {
    if (files.length !== 1 || !files[0]?.type.startsWith('image/'))
      return false;
    openImage($getSelection()?.clone() ?? null, files[0]);
    return true;
  };
  return mergeRegister(
    editor.registerCommand(DRAG_DROP_PASTE, accept, COMMAND_PRIORITY_LOW),
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        const [, files, hasText] = eventFiles(event);
        if (hasText || !accept(files)) return false;
        // Suppress the browser's own image insertion while the dialog is open.
        event.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_LOW
    )
  );
}
