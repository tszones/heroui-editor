import { useState, useSyncExternalStore } from 'react';
import {
  type Attachment,
  type AttachmentOptions,
  AttachmentStore,
} from './attachments.ts';

/** Resolves with the address of the stored file. Tell the progress from 0 to 1. */
export type AttachmentUploader = (
  file: File,
  signal: AbortSignal,
  onProgress: (progress: number) => void
) => Promise<string>;

export interface AttachmentsState {
  items: readonly Attachment[];
  add: (files: Iterable<File>) => void;
  /** Stops an upload, or takes a file off the list. */
  remove: (id: string) => void;
  retry: (id: string) => void;
  /** True once every file can be sent. */
  isReady: boolean;
  /** For `useComposer`, which empties the list when the message leaves. */
  store: AttachmentStore;
}

const none: readonly Attachment[] = [];

/** Files to send along with a text. Pass the result to `useComposer`. */
export function useAttachments(
  options: AttachmentOptions = {}
): AttachmentsState {
  const [store] = useState(() => new AttachmentStore(options));
  store.options = options;
  const items = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => none
  );
  return {
    items,
    add: store.add,
    remove: store.remove,
    retry: store.retry,
    isReady: items.every(({ status }) => status === 'done'),
    store,
  };
}
