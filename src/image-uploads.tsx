import { useCallback, useContext } from 'react';
import { useBuiltInImage } from './image-insert.tsx';
import { ImageUploadContext } from './image-upload-context.ts';
import { imageUploadState } from './image-upload-state.ts';
import { imageWriting } from './image-writing-on-demand.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { whenLoaded } from './when-loaded.ts';

/** Connects the host's `uploadImage` while the editor is on the page. */
export function ImageUploads() {
  const editor = useEditorComposer();
  const upload = useContext(ImageUploadContext);
  // Hosts pass a new function on most renders; the next file uses the latest.
  imageUploadState(editor).uploader = useBuiltInImage() ? upload : undefined;
  const bind = useCallback(
    (element: HTMLElement | null) =>
      element && upload
        ? whenLoaded(imageWriting, ({ registerPastedImageUploads }) =>
            registerPastedImageUploads(editor, upload)
          )
        : undefined,
    [editor, upload]
  );
  return upload ? <span ref={bind} hidden /> : null;
}
