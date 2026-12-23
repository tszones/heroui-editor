import { $getNodeByKey, type LexicalEditor, PASTE_TAG } from 'lexical';
import { useCallback, useContext } from 'react';
import { CONTINUED_EDIT_TAG } from './editor-history.ts';
import { useBuiltInImage } from './image-insert.tsx';
import { ImageNode } from './image-node.tsx';
import {
  type ImageUploader,
  imageSource,
  pendingImageSource,
} from './image-source.ts';
import { imageUploads } from './image-upload.ts';
import { ImageUploadContext } from './image-upload-context.ts';
import { useEditorComposer } from './use-editor-instance.ts';

const embedded = /^data:(image\/([a-z]+));base64,(.+)$/i;

function readFile(src: string): File | null {
  const [, type, extension, data] = embedded.exec(src) ?? [];
  if (!type || !data) return null;
  const bytes = Uint8Array.from(atob(data), (character) =>
    character.charCodeAt(0)
  );
  return new File([bytes], `image.${extension}`, { type });
}

/**
 * Word and Google Docs paste pictures as data inside the document. Hand them
 * to the host's upload, so the saved document holds an address instead. The
 * picture stays as it is when the upload fails.
 */
export function registerPastedImageUploads(
  editor: LexicalEditor,
  upload: ImageUploader
): () => void {
  const request = new AbortController();
  const { signal } = request;

  async function store(key: string) {
    const src = editor.read(() => {
      const node = $getNodeByKey(key);
      return node instanceof ImageNode ? node.getImage().src : '';
    });
    // A pasted file has its own upload already.
    const file = src === pendingImageSource ? null : readFile(src);
    if (!file) return;
    const url = await upload(file, signal).then(imageSource, () => null);
    if (!url || signal.aborted) return;
    editor.update(
      () => {
        const node = $getNodeByKey(key);
        // Keeps the size, the link and the caption of the picture.
        if (node instanceof ImageNode && node.getImage().src === src)
          node.setImage({ src: url });
      },
      // Undo removes the paste, not the upload.
      { tag: ['history-merge', CONTINUED_EDIT_TAG] }
    );
  }

  const unregister = editor.registerMutationListener(
    ImageNode,
    (mutations, { updateTags }) => {
      if (!updateTags.has(PASTE_TAG)) return;
      for (const [key, change] of mutations)
        if (change === 'created') void store(key);
    },
    { skipInitialization: true }
  );
  return () => {
    unregister();
    // A host may pass a new function on every render. Only closing the editor
    // stops an upload that is under way.
    queueMicrotask(() => {
      if (!editor.getRootElement()) request.abort();
    });
  };
}

/** Connects the host's `uploadImage` while the editor is on the page. */
export function ImageUploads() {
  const editor = useEditorComposer();
  const upload = useContext(ImageUploadContext);
  // Hosts pass a new function on most renders; the next file uses the latest.
  imageUploads(editor).uploader = useBuiltInImage() ? upload : undefined;
  const bind = useCallback(
    (element: HTMLElement | null) =>
      element && upload
        ? registerPastedImageUploads(editor, upload)
        : undefined,
    [editor, upload]
  );
  return upload ? <span ref={bind} hidden /> : null;
}
