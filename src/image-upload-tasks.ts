import type { LexicalEditor, NodeKey } from 'lexical';
import type { EditorImage, ImageUploader } from './image-source.ts';
import { type ImageUpload, imageUploadState } from './image-upload-state.ts';
import { registerFileStore } from './unstored-files.ts';
import type { ImageUploadItem } from './use-image-upload.ts';

export interface UploadTask extends ImageUpload {
  file: File;
  upload: ImageUploader;
  controller: AbortController;
  /** Saved in a new image until its address is known, so copies have it too. */
  id: string;
  /** Address of the image when the upload began. */
  from: string;
  /** What an earlier upload stored for this image. */
  earlier?: Partial<EditorImage>;
  /** Stopped: the image was deleted or got an address. Undo goes on. */
  removed?: boolean;
  /** Taken off the list. Undo may still need its address. */
  dismissed?: boolean;
}

/** The uploads of an editor, by image, and who listens to them. */
export class UploadTasks {
  readonly tasks = new Map<NodeKey, UploadTask>();
  /** Upload ids of images that were copied while they waited. */
  readonly copies = new Map<NodeKey, string>();
  private readonly listeners: Set<() => void>;
  private items: readonly ImageUploadItem[] | null = null;
  private readonly tellComposer: () => void;

  constructor(editor: LexicalEditor) {
    // Pictures ask there, so they need none of this to be drawn.
    const state = imageUploadState(editor);
    state.get = this.get;
    this.listeners = state.listeners;
    this.tellComposer = registerFileStore(editor, () =>
      this.list().some(({ status }) => status !== 'done')
    );
  }

  get = (key: NodeKey): ImageUpload | undefined => {
    const task = this.tasks.get(this.ownerOf(key));
    return task?.removed ? undefined : task;
  };

  /** The image whose upload a copy waits for, or the image itself. */
  ownerOf(key: NodeKey): NodeKey {
    const id = this.copies.get(key);
    const owner = id && [...this.tasks].find(([, task]) => task.id === id);
    return owner ? owner[0] : key;
  }

  /** Every upload since the editor opened, in the order they began. */
  list = (): readonly ImageUploadItem[] => {
    this.items ??= [...this.tasks]
      .filter(([, { removed, dismissed }]) => !removed && !dismissed)
      .map(([key, { name, status, progress, preview, stored }]) => ({
        key,
        name,
        status,
        progress,
        // The stored picture takes over, so a list never loses its image.
        preview: preview ?? stored?.src,
      }));
    return this.items;
  };

  subscribe = (notify: () => void) => {
    this.listeners.add(notify);
    return () => {
      this.listeners.delete(notify);
    };
  };

  /** Whole percents only: more would draw the page again for nothing. */
  report(key: NodeKey, signal: AbortSignal, fraction: number) {
    const task = this.tasks.get(key);
    if (task?.status !== 'uploading' || signal.aborted) return;
    if (!Number.isFinite(fraction)) return;
    const progress = Math.round(Math.min(1, Math.max(0, fraction)) * 100) / 100;
    if (progress !== task.progress) this.set(key, { ...task, progress });
  }

  set(key: NodeKey, task: UploadTask) {
    this.tasks.set(key, task);
    this.emit();
  }

  emit() {
    this.items = null;
    for (const notify of this.listeners) notify();
    this.tellComposer();
  }
}
