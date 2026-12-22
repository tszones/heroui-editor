import {
  $getRoot,
  $isElementNode,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  type LexicalNode,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { useCallback, useSyncExternalStore } from 'react';
import { CONTINUED_EDIT_TAG } from './editor-history.ts';
import { type FileUploader, UploadError } from './file-source.ts';
import { registerFileStore } from './unstored-files.ts';
import { UploadedNode } from './uploaded-node.ts';

/** `offline` starts again by itself once the browser is back online. */
export type UploadFailure = 'failed' | 'offline' | 'invalid';

export interface Upload {
  file: File;
  status: 'uploading' | 'failed' | 'done';
  /** 0 to 100, or nothing when the host does not report progress. */
  percent?: number;
  failure?: UploadFailure;
  /** Copy from the host's `UploadError`. */
  message?: string;
}

interface UploadTask {
  upload: Upload;
  uploader: FileUploader;
  /** Checks the returned address, or returns an empty string. */
  accept: (url: string) => string;
  /** Runs in the update that stores the address. */
  finish?: (node: UploadedNode) => void;
  url: string;
  request?: AbortController;
}

export interface UploadOptions {
  file: File;
  uploader: FileUploader;
  accept: (url: string) => string;
  finish?: (node: UploadedNode) => void;
}

interface UploadStore {
  tasks: Map<string, UploadTask>;
  listeners: Set<() => void>;
  tellComposer: () => void;
}

const stores = new WeakMap<LexicalEditor, UploadStore>();

function storeOf(editor: LexicalEditor): UploadStore {
  let store = stores.get(editor);
  if (!store) {
    const tasks: UploadStore['tasks'] = new Map();
    const tellComposer = registerFileStore(editor, () =>
      hasUnstored(editor, tasks)
    );
    store = { tasks, listeners: new Set(), tellComposer };
    stores.set(editor, store);
  }
  return store;
}

function report(editor: LexicalEditor, task: UploadTask, next: Upload) {
  task.upload = next;
  const { listeners, tellComposer } = storeOf(editor);
  for (const listener of listeners) listener();
  tellComposer();
}

function $uploadedNodes(id: string): UploadedNode[] {
  const found: UploadedNode[] = [];
  const visit = (node: LexicalNode) => {
    if (node instanceof UploadedNode) {
      if (node.getUpload() === id) found.push(node);
    } else if ($isElementNode(node)) node.getChildren().forEach(visit);
  };
  visit($getRoot());
  return found;
}

/** A file whose block has been deleted does not count. */
function hasUnstored(editor: LexicalEditor, tasks: UploadStore['tasks']) {
  const open = [...tasks].filter(([, { upload }]) => upload.status !== 'done');
  if (open.length === 0) return false;
  return editor
    .getEditorState()
    .read(() => open.some(([id]) => $uploadedNodes(id).length > 0));
}

/**
 * Writes the address into every block that waits for it. The same undo step as
 * the insertion, and no focus or scrolling: the writer may be typing elsewhere.
 */
export function settleUpload(editor: LexicalEditor, id: string) {
  const task = storeOf(editor).tasks.get(id);
  if (!task?.url) return;
  editor.update(
    () => {
      for (const node of $uploadedNodes(id)) {
        node.setSource(task.url);
        task.finish?.(node);
      }
    },
    {
      tag: [
        HISTORY_MERGE_TAG,
        CONTINUED_EDIT_TAG,
        SKIP_DOM_SELECTION_TAG,
        SKIP_SCROLL_INTO_VIEW_TAG,
      ],
    }
  );
}

function failureOf(error: unknown): Pick<Upload, 'failure' | 'message'> {
  if (error instanceof UploadError)
    return { failure: 'failed', message: error.message };
  return { failure: navigator.onLine ? 'failed' : 'offline' };
}

async function run(editor: LexicalEditor, id: string, task: UploadTask) {
  const { file } = task.upload;
  const request = new AbortController();
  task.request = request;
  report(editor, task, { file, status: 'uploading' });
  try {
    const url = await task.uploader(file, request.signal, (fraction) => {
      const percent = Math.round(Math.min(Math.max(fraction, 0), 1) * 100);
      if (request.signal.aborted || task.request !== request) return;
      if (percent !== task.upload.percent)
        report(editor, task, { file, status: 'uploading', percent });
    });
    if (request.signal.aborted) return;
    task.request = undefined;
    task.url = task.accept(url);
    if (!task.url) {
      report(editor, task, { file, status: 'failed', failure: 'invalid' });
      return;
    }
    report(editor, task, { file, status: 'done', percent: 100 });
    settleUpload(editor, id);
  } catch (error) {
    if (request.signal.aborted) return;
    task.request = undefined;
    report(editor, task, { file, status: 'failed', ...failureOf(error) });
  }
}

/** Starts at once and returns the id the block keeps until the file is stored. */
export function startUpload(
  editor: LexicalEditor,
  { file, ...options }: UploadOptions
): string {
  const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  const task: UploadTask = {
    ...options,
    url: '',
    upload: { file, status: 'uploading' },
  };
  storeOf(editor).tasks.set(id, task);
  void run(editor, id, task);
  return id;
}

export function retryUpload(editor: LexicalEditor, id: string) {
  const task = storeOf(editor).tasks.get(id);
  if (task?.upload.status === 'failed') void run(editor, id, task);
}

/** Stops the request. The file stays known, so undo can offer a retry. */
export function cancelUpload(editor: LexicalEditor, id: string) {
  const task = storeOf(editor).tasks.get(id);
  if (!task || task.upload.status === 'done') return;
  task.request?.abort();
  task.request = undefined;
  report(editor, task, {
    file: task.upload.file,
    status: 'failed',
    failure: 'failed',
  });
}

export function retryOfflineUploads(editor: LexicalEditor) {
  for (const [id, { upload }] of storeOf(editor).tasks)
    if (upload.failure === 'offline') retryUpload(editor, id);
}

/** For the end of the editor: stops every request and forgets the files. */
export function stopUploads(editor: LexicalEditor) {
  for (const id of storeOf(editor).tasks.keys()) cancelUpload(editor, id);
  storeOf(editor).tasks.clear();
}

/**
 * Files in the document that are still on their way. Ask before you submit a
 * form or close the page: the saved document has no address for them yet.
 */
export function getPendingUploads(editor: LexicalEditor): number {
  const running = [...storeOf(editor).tasks].filter(
    ([, { upload }]) => upload.status === 'uploading'
  );
  return editor.read(
    () => running.filter(([id]) => $uploadedNodes(id).length > 0).length
  );
}

export function useUpload(
  editor: LexicalEditor,
  id: string
): Upload | undefined {
  const subscribe = useCallback(
    (listener: () => void) => {
      const { listeners } = storeOf(editor);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    [editor]
  );
  const read = () => storeOf(editor).tasks.get(id)?.upload;
  return useSyncExternalStore(subscribe, read, read);
}
