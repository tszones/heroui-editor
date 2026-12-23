import type { BaseSelection, LexicalEditor } from 'lexical';
import { ImageDialog } from './image-dialog.tsx';
import { insertImageFile } from './image-files.ts';
import { insertImage } from './image-insert-command.ts';

/** Asks for a picture and puts it where the caret was. */
export function ImageInsertDialog({
  editor,
  selection,
  onClose,
}: {
  editor: LexicalEditor;
  selection: BaseSelection | null;
  onClose: () => void;
}) {
  // Return to the new caret as the modal releases its focus scope.
  const returnFocus = () =>
    requestAnimationFrame(() => {
      if (editor.isEditable()) editor.focus();
    });
  return (
    <ImageDialog
      onApply={(image) => {
        insertImage(editor, image, { selection });
        returnFocus();
      }}
      onFile={(file, altText) => {
        insertImageFile(editor, file, altText, selection);
        returnFocus();
      }}
      onClose={onClose}
    />
  );
}
