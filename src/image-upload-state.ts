import type { LexicalEditor, NodeKey } from 'lexical';
import { useCallback, useSyncExternalStore } from 'react';
import type { EditorImage, ImageUploader } from './image-source.ts';

export interface ImageUpload {
  status: 'uploading' | 'failed' | 'done';
  name: string;
  /** 0 to 1, or nothing while the host does not report it. */
  progress?: number;
  /**
   * Local address of the file, shown until the stored image has loaded. It is
   * missing until the size is known, so the picture appears at its final size.
   */
  preview?: string;
  size?: { width: number; height: number };
  /** What the document gets when the upload is done. */
  stored?: Partial<EditorImage>;
  /** The image was already in the document, so undo must bring it back. */
  replaces: boolean;
}

/** What a picture shows of its upload. `image-upload.ts` does the work. */
export interface ImageUploadState {
  /** Set while the host stores files and the document can be changed. */
  uploader: ImageUploader | undefined;
  /** The upload an image waits for. */
  get: (key: NodeKey) => ImageUpload | undefined;
  listeners: Set<() => void>;
}

const states = new WeakMap<LexicalEditor, ImageUploadState>();

export function imageUploadState(editor: LexicalEditor): ImageUploadState {
  let state = states.get(editor);
  if (!state) {
    state = { uploader: undefined, get: () => undefined, listeners: new Set() };
    states.set(editor, state);
  }
  return state;
}

export function useImageUpload(
  editor: LexicalEditor,
  key: NodeKey
): ImageUpload | undefined {
  const state = imageUploadState(editor);
  const { listeners } = state;
  const subscribe = useCallback(
    (notify: () => void) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    [listeners]
  );
  return useSyncExternalStore(
    subscribe,
    () => state.get(key),
    () => undefined
  );
}
