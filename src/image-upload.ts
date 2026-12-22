import {
  $getNodeByKey,
  HISTORIC_TAG,
  HISTORY_MERGE_TAG,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { CONTINUED_EDIT_TAG } from './editor-history.ts';
import { removeImage } from './image-commands.ts';
import { measureImage } from './image-measure.ts';
import { $getImageNode } from './image-query.ts';
import {
  type EditorImage,
  type ImageUploader,
  imageSource,
  pendingImageSource,
} from './image-source.ts';
import type { ImageUploadTask as Task } from './image-upload-task.ts';
import { checkUploadAddress } from './prop-check.ts';
import { registerFileStore } from './unstored-files.ts';
import type { ImageUpload, ImageUploadItem } from './use-image-upload.ts';

/**
 * Files on their way to the host, by image. They stay out of the document:
 * it only learns the final address, so nothing temporary can be saved.
 */
export class ImageUploads {
  private readonly tasks = new Map<NodeKey, Task>();
  private readonly listeners = new Set<() => void>();
  private items: readonly ImageUploadItem[] | null = null;
  /** Set while the host stores files and the document can be changed. */
  uploader: ImageUploader | undefined;

  private readonly tellComposer: () => void;

  constructor(private readonly editor: LexicalEditor) {
    this.tellComposer = registerFileStore(editor, () =>
      this.list().some(({ status }) => status !== 'done')
    );
  }

  get = (key: NodeKey): ImageUpload | undefined => this.tasks.get(key);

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

  /** Listens for undo, for removed images and for the editor going away. */
  register = () => {
    const { editor } = this;
    const stopUpdates = editor.registerUpdateListener(({ tags }) => {
      if (tags.has(HISTORIC_TAG)) this.restore();
      this.stopRemoved();
    });
    const stopRoot = editor.registerRootListener((root) => {
      if (!root) this.stopAll();
    });
    return () => {
      stopUpdates();
      stopRoot();
    };
  };

  /** `replaces` tells a picture that was there from one made for this file. */
  start(
    key: NodeKey,
    file: File,
    upload: ImageUploader,
    replaces: boolean
  ): void {
    this.drop(key);
    void this.run(key, {
      status: 'uploading',
      name: file.name,
      file,
      upload,
      controller: new AbortController(),
      replaces,
    });
  }

  retry = (key: NodeKey): void => {
    const task = this.tasks.get(key);
    if (task?.status !== 'failed') return;
    const controller = new AbortController();
    void this.run(key, {
      ...task,
      status: 'uploading',
      progress: undefined,
      controller,
      removed: false,
    });
  };

  /** A new image goes, a replaced one shows its old picture again. */
  dismiss = (key: NodeKey): void => {
    const task = this.tasks.get(key);
    if (!task) return;
    if (task.status === 'done') this.set(key, { ...task, dismissed: true });
    else if (task.replaces) {
      this.drop(key);
      this.emit();
    } else removeImage(this.editor, key);
  };

  /** Shows the file, and saves its size with the step that inserted it. */
  private async showPreview(key: NodeKey, { file, replaces }: Task) {
    const preview = URL.createObjectURL(file);
    const size = await measureImage(preview);
    const task = this.tasks.get(key);
    if (task?.file !== file || task.status === 'done')
      return URL.revokeObjectURL(preview);
    this.set(key, { ...task, preview, size });
    if (size && !replaces) this.store(key, size, false);
  }

  private async run(key: NodeKey, task: Task): Promise<void> {
    this.set(key, task);
    if (!task.preview) void this.showPreview(key, task);
    const { signal } = task.controller;
    try {
      const given = await task.upload(task.file, signal, (fraction) =>
        this.report(key, signal, fraction)
      );
      const url = imageSource(given);
      checkUploadAddress(given, url);
      if (!url) throw new TypeError('Invalid image source');
      // Loading it first lets the page swap the preview without a gap.
      const size = await measureImage(url);
      if (signal.aborted) return;
      const stored = { src: url, width: size?.width, height: size?.height };
      const preview = this.tasks.get(key)?.preview;
      this.set(key, { ...task, preview: undefined, status: 'done', stored });
      this.store(key, stored, task.replaces);
      if (preview) URL.revokeObjectURL(preview);
    } catch {
      const latest = this.tasks.get(key);
      if (latest && !signal.aborted)
        this.set(key, { ...latest, status: 'failed' });
    }
  }

  /** Whole percents only: more would draw the page again for nothing. */
  private report(key: NodeKey, signal: AbortSignal, fraction: number) {
    const task = this.tasks.get(key);
    if (task?.status !== 'uploading' || signal.aborted) return;
    if (!Number.isFinite(fraction)) return;
    const progress = Math.round(Math.min(1, Math.max(0, fraction)) * 100) / 100;
    if (progress !== task.progress) this.set(key, { ...task, progress });
  }

  private store(key: NodeKey, stored: Partial<EditorImage>, push: boolean) {
    this.editor.update(() => $getImageNode(key)?.setImage(stored), {
      tag: [
        push ? HISTORY_PUSH_TAG : HISTORY_MERGE_TAG,
        CONTINUED_EDIT_TAG,
        SKIP_DOM_SELECTION_TAG,
      ],
    });
  }

  /** Undo can return to a moment before the address was known. */
  private restore() {
    for (const [key, { stored, replaces, removed }] of this.tasks) {
      const image = this.read(key);
      if (image && removed) this.retry(key);
      else if (stored && !replaces && image?.src === pendingImageSource)
        this.store(key, stored, false);
    }
  }

  private stopRemoved() {
    for (const [key, task] of this.tasks) {
      if (task.status === 'done' || task.removed || this.read(key)) continue;
      task.controller.abort();
      this.set(key, { ...task, status: 'failed', removed: true });
    }
  }

  private read(key: NodeKey): EditorImage | undefined {
    return this.editor
      .getEditorState()
      .read(() =>
        $getNodeByKey(key) ? $getImageNode(key)?.getImage() : undefined
      );
  }

  private set(key: NodeKey, task: Task) {
    this.tasks.set(key, task);
    this.emit();
  }

  private drop(key: NodeKey) {
    const task = this.tasks.get(key);
    if (!task) return;
    task.controller.abort();
    if (task.preview) URL.revokeObjectURL(task.preview);
    this.tasks.delete(key);
  }

  private stopAll() {
    for (const key of [...this.tasks.keys()]) this.drop(key);
  }

  private emit() {
    this.items = null;
    for (const notify of this.listeners) notify();
    this.tellComposer();
  }
}

const stores = new WeakMap<LexicalEditor, ImageUploads>();

export function imageUploads(editor: LexicalEditor): ImageUploads {
  let store = stores.get(editor);
  if (!store) {
    store = new ImageUploads(editor);
    stores.set(editor, store);
  }
  return store;
}
