import { DRAG_DROP_PASTE } from '@lexical/rich-text';
import { eventFiles, mergeRegister } from '@lexical/utils';
import {
  $addUpdateTag,
  $getSelection,
  $isNodeSelection,
  type BaseSelection,
  COMMAND_PRIORITY_LOW,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  PASTE_COMMAND,
} from 'lexical';
import { isBlockAllowed } from './block-access.ts';
import {
  $insertDocumentBlock,
  $restoreBlockSelection,
} from './block-insert.ts';
import { createEntityId } from './entity-id.ts';
import { $createImageNode, type ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import { $arrangeInserted } from './image-row-arrange.ts';
import { pendingImageSource } from './image-source.ts';
import { imageUploads } from './image-upload.ts';
import { $setUploadId } from './image-upload-id.ts';
import { imageUploadState } from './image-upload-state.ts';

/** Shows the files at once and uploads them behind the pictures. */
function $insertFiles(
  editor: LexicalEditor,
  files: readonly File[],
  altText = ''
): boolean {
  const uploads = imageUploads(editor);
  const { uploader } = imageUploadState(editor);
  if (!uploader || !editor.isEditable()) return false;
  $addUpdateTag(HISTORY_PUSH_TAG);
  const images: ImageNode[] = [];
  for (const file of files) {
    const id = createEntityId('image');
    const image = $createImageNode({ src: pendingImageSource, altText });
    $setUploadId(image, id);
    const last = images.at(-1);
    if (last) last.insertAfter(image);
    else $insertDocumentBlock(image);
    images.push(image);
    uploads.start(image.getKey(), file, uploader, false, id);
  }
  $arrangeInserted(images);
  return true;
}

export function insertImageFile(
  editor: LexicalEditor,
  file: File,
  altText: string,
  selection: BaseSelection | null
): void {
  editor.update(() => {
    $restoreBlockSelection(selection);
    $insertFiles(editor, [file], altText);
  });
}

/** One picture pasted over a selected one takes its place, as text does. */
function $replaceSelected(
  editor: LexicalEditor,
  files: readonly File[]
): boolean {
  const selection = $getSelection();
  const { uploader } = imageUploadState(editor);
  if (!$isNodeSelection(selection) || !uploader) return false;
  const [image, ...others] = selection.getNodes();
  const isOne = files.length === 1 && files[0].type.startsWith('image/');
  if (!isOne || others.length > 0 || !$isImageNode(image)) return false;
  if (!editor.isEditable()) return false;
  imageUploads(editor).start(image.getKey(), files[0], uploader, true);
  return true;
}

/** Accepts image files. Leaves rich clipboard content to Lexical's importer. */
export function registerImageFiles(editor: LexicalEditor): () => void {
  const $accept = (files: File[]) => {
    const images = files.filter(({ type }) => type.startsWith('image/'));
    if (images.length === 0 || !isBlockAllowed(editor, 'image')) return false;
    return $insertFiles(editor, images);
  };
  return mergeRegister(
    editor.registerCommand(DRAG_DROP_PASTE, $accept, COMMAND_PRIORITY_LOW),
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        if (!imageUploadState(editor).uploader) return false;
        const [, files, hasText] = eventFiles(event);
        if (hasText || !($replaceSelected(editor, files) || $accept(files)))
          return false;
        // Suppress the browser's own image insertion.
        event.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_LOW
    )
  );
}
