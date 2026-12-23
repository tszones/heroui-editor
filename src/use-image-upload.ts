import type { LexicalEditor, NodeKey } from 'lexical';
import { useCallback, useSyncExternalStore } from 'react';
import { imageUploads } from './image-upload.ts';
import type { ImageUpload } from './image-upload-state.ts';

export interface ImageUploadItem
  extends Pick<ImageUpload, 'name' | 'status' | 'progress'> {
  /** Address to show: the local file, then the stored picture. */
  preview?: string;
  /** The image in the document. Pass it to `retry` and `dismiss`. */
  key: NodeKey;
}

export interface ImageUploadsState {
  /** Every upload since the editor opened, in the order they began. */
  items: readonly ImageUploadItem[];
  /** Sends the file of a failed upload again. */
  retry: (key: NodeKey) => void;
  /**
   * Takes an upload off the list. One that is not done also stops: a new image
   * leaves the document, a replaced one shows its old picture again.
   */
  dismiss: (key: NodeKey) => void;
}

const nothing: readonly ImageUploadItem[] = [];

export interface ImageUploadsOptions {
  /**
   * Milliseconds until the list is empty again after the last upload is done.
   * @default never
   */
  dismissAfter?: number;
}

/** Calls `notify` for each change, and clears the list once all are done. */
function watchUploads(
  uploads: ReturnType<typeof imageUploads>,
  dismissAfter: number | undefined,
  notify: () => void
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const plan = () => {
    clearTimeout(timer);
    if (dismissAfter === undefined) return;
    const items = uploads.list();
    if (!items.length || items.some(({ status }) => status !== 'done')) return;
    timer = setTimeout(() => {
      for (const { key } of items) uploads.dismiss(key);
    }, dismissAfter);
  };
  plan();
  const stop = uploads.subscribe(() => {
    plan();
    notify();
  });
  return () => {
    clearTimeout(timer);
    stop();
  };
}

/** The image uploads of an editor, for a list of your own. */
export function useImageUploads(
  editor: LexicalEditor,
  { dismissAfter }: ImageUploadsOptions = {}
): ImageUploadsState {
  const uploads = imageUploads(editor);
  const { list, retry, dismiss } = uploads;
  const subscribe = useCallback(
    (notify: () => void) => watchUploads(uploads, dismissAfter, notify),
    [uploads, dismissAfter]
  );
  const items = useSyncExternalStore(subscribe, list, () => nothing);
  return { items, retry, dismiss };
}
