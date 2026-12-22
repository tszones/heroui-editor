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
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import { isBlockAllowed } from './block-access.ts';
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
    files: File[];
  } | null>(null);
  const applied = useRef(false);
  const openImage = useCallback(
    (selection = captureSelection(editor), ...files: File[]) => {
      if (editor.isEditable()) setRequest({ selection, files });
    },
    [editor]
  );
  const imageDialog = request ? (
    <ImageDialog
      key={request.files.length}
      initialFile={request.files[0]}
      onApply={(image) => {
        applied.current = true;
        insertImage(editor, image, request.selection);
        // Return to the new caret as the modal releases its focus scope.
        requestAnimationFrame(() => {
          if (editor.isEditable()) editor.focus();
        });
      }}
      onClose={() => {
        const files = request.files.slice(1);
        // Cancelling one picture also drops the ones waiting behind it.
        const next = applied.current && files.length > 0;
        applied.current = false;
        setRequest(
          next ? { selection: captureSelection(editor), files } : null
        );
      }}
    />
  ) : null;
  return { openImage, imageDialog };
}

/** Accept image files. Leave rich clipboard content to Lexical's importer. */
export function registerImageFiles(
  editor: LexicalEditor,
  openImage: (selection: BaseSelection | null, ...files: File[]) => void
) {
  const accept = (files: File[]) => {
    const images = files.filter(({ type }) => type.startsWith('image/'));
    if (images.length === 0 || !isBlockAllowed(editor, 'image')) return false;
    openImage($getSelection()?.clone() ?? null, ...images);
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
