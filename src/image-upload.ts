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
import { createEntityId } from './entity-id.ts';
import { removeImage } from './image-commands.ts';
import { measureImage } from './image-measure.ts';
import { $getImageNode } from './image-query.ts';
import {
  type EditorImage,
  type ImageUploader,
  imageSource,
  pendingImageSource,
} from './image-source.ts';
import { $getUploadId } from './image-upload-id.ts';
import { type UploadTask, UploadTasks } from './image-upload-tasks.ts';
import { checkUploadAddress } from './prop-check.ts';

/**
 * Files on their way to the host, by image. They stay out of the document:
 * it only learns the final address, so nothing temporary can be saved.
 */
export class ImageUploads extends UploadTasks {
  /** Set while the host stores files and the document can be changed. */
  uploader: ImageUploader | undefined;

  constructor(private readonly editor: LexicalEditor) {
    super(editor);
  }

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

  /** A copy, or an image that was cut and pasted, waits for the same file. */
  connect(key: NodeKey): void {
    const image = this.read(key);
    const id = image?.src === pendingImageSource ? this.readId(key) : '';
    if (!id || this.tasks.get(key)?.id === id) return;
    const known = [...this.tasks].find(([, task]) => task.id === id);
    if (!known) return;
    const [owner, task] = known;
    if (task.stored) this.store(key, task.stored, false);
    else if (task.removed) {
      this.hand(owner, key, task);
    } else {
      this.copies.set(key, id);
      this.emit();
    }
  }

  /** Sends the file again, for another image than before. */
  private hand(from: NodeKey, to: NodeKey, task: UploadTask) {
    this.tasks.delete(from);
    this.copies.delete(to);
    this.tasks.set(to, { ...task, status: 'failed', from: pendingImageSource });
    this.retry(to);
  }

  /** `replaces` tells a picture that was there from one made for this file. */
  start(
    key: NodeKey,
    file: File,
    upload: ImageUploader,
    replaces: boolean,
    id = this.tasks.get(key)?.id ?? createEntityId('image')
  ): void {
    const last = this.tasks.get(key);
    const from = this.read(key)?.src ?? pendingImageSource;
    this.drop(key);
    void this.run(key, {
      status: 'uploading',
      name: file.name,
      file,
      upload,
      controller: new AbortController(),
      id,
      from,
      earlier: last?.stored ?? last?.earlier,
      // Without an address so far there is no picture to go back to.
      replaces: replaces && from !== pendingImageSource,
    });
  }

  retry = (copy: NodeKey): void => {
    const key = this.ownerOf(copy);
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
    const task = this.tasks.get(this.ownerOf(key));
    if (!task) return;
    if (task.status === 'done') this.set(key, { ...task, dismissed: true });
    else if (task.replaces) {
      this.drop(key);
      this.emit();
    } else removeImage(this.editor, key);
  };

  /** Shows the file, and saves its size with the step that inserted it. */
  private async showPreview(key: NodeKey, { file, replaces }: UploadTask) {
    const preview = URL.createObjectURL(file);
    const size = await measureImage(preview);
    const task = this.tasks.get(key);
    if (task?.file !== file || task.status === 'done')
      return URL.revokeObjectURL(preview);
    this.set(key, { ...task, preview, size });
    if (size && !replaces) this.store(key, size, false);
  }

  private async run(key: NodeKey, task: UploadTask): Promise<void> {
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
      const size = (await measureImage(url)) ?? this.tasks.get(key)?.size;
      if (signal.aborted) return;
      const stored = { src: url, width: size?.width, height: size?.height };
      const preview = this.tasks.get(key)?.preview;
      this.set(key, { ...task, preview: undefined, status: 'done', stored });
      this.store(key, stored, task.replaces);
      for (const [copy, id] of this.copies)
        if (id === task.id) this.connect(copy);
      if (preview) URL.revokeObjectURL(preview);
    } catch {
      const latest = this.tasks.get(key);
      if (latest && !signal.aborted)
        this.set(key, { ...latest, status: 'failed' });
    }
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
    for (const [key, task] of this.tasks) {
      const src = this.read(key)?.src;
      const address = task.replaces ? task.earlier : task.stored;
      if (src === task.from && task.removed) this.retry(key);
      else if (address && src === pendingImageSource)
        this.store(key, address, false);
    }
  }

  private stopRemoved() {
    for (const [key, task] of [...this.tasks]) {
      if (task.status === 'done' || task.removed) continue;
      // Another address counts as well: the writer chose that picture.
      const src = this.read(key)?.src;
      if (src === task.from) continue;
      task.controller.abort();
      const heir = [...this.copies].find(
        ([copy, id]) =>
          id === task.id && this.read(copy)?.src === pendingImageSource
      );
      if (heir) this.hand(key, heir[0], task);
      else this.set(key, { ...task, status: 'failed', removed: true });
    }
  }

  private read(key: NodeKey): EditorImage | undefined {
    return this.editor
      .getEditorState()
      .read(() =>
        $getNodeByKey(key) ? $getImageNode(key)?.getImage() : undefined
      );
  }

  private readId = (key: NodeKey): string =>
    this.editor.getEditorState().read(() => {
      const image = $getImageNode(key);
      return image ? $getUploadId(image) : '';
    });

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
