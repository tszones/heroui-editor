import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import {
  $getRoot,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import { $createFileNode } from '../src/file-node.tsx';
import {
  type FileUploader,
  fileSource,
  UploadError,
} from '../src/file-source.ts';
import { getPendingUploads } from '../src/pending-uploads.ts';
import {
  cancelUpload,
  retryOfflineUploads,
  retryUpload,
  settleUpload,
  startUpload,
  stopUploads,
} from '../src/upload-store.ts';
import { fullEditor } from './reader-editor.ts';

const file = new File(['12345'], 'plan.pdf', { type: 'application/pdf' });
const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

/** An uploader the test finishes by hand, once per attempt. */
function manual() {
  const calls: {
    signal: AbortSignal;
    progress: (fraction: number) => void;
    resolve: (url: string) => void;
    reject: (error: unknown) => void;
  }[] = [];
  const uploader: FileUploader = (_file, signal, progress) =>
    new Promise((resolve, reject) =>
      calls.push({ signal, progress, resolve, reject })
    );
  return { calls, uploader };
}

function insert(editor: LexicalEditor, uploader: FileUploader) {
  const id = startUpload(editor, { file, uploader, accept: fileSource });
  editor.update(
    () => {
      $getRoot().append(
        $createFileNode({ src: '', name: file.name, size: file.size }, id)
      );
    },
    { discrete: true, tag: HISTORY_PUSH_TAG }
  );
  return id;
}

const blocks = (editor: LexicalEditor): object[] =>
  editor.getEditorState().toJSON().root.children;

const online = Object.getOwnPropertyDescriptor(navigator, 'onLine');
function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { configurable: true, value });
}
afterEach(() => {
  if (online) Object.defineProperty(navigator, 'onLine', online);
  else setOnline(true);
});

describe('an upload', () => {
  test('stores the address in the block that waits for it', async () => {
    setOnline(true);
    const editor = fullEditor();
    const { calls, uploader } = manual();
    const id = insert(editor, uploader);
    expect(blocks(editor)).toMatchObject([{ src: '', upload: id }]);
    expect(getPendingUploads(editor)).toBe(1);
    calls[0].progress(0.4);
    calls[0].resolve('/files/plan.pdf');
    await tick();
    expect(blocks(editor)).toMatchObject([
      { src: '/files/plan.pdf', name: 'plan.pdf', size: 5 },
    ]);
    expect(blocks(editor)[0]).not.toHaveProperty('upload');
    expect(getPendingUploads(editor)).toBe(0);
  });

  test('can be tried again after an error, with one request at a time', async () => {
    setOnline(true);
    const editor = fullEditor();
    const { calls, uploader } = manual();
    const id = insert(editor, uploader);
    retryUpload(editor, id);
    expect(calls).toHaveLength(1);
    calls[0].reject(new Error('500'));
    await tick();
    expect(blocks(editor)).toMatchObject([{ src: '', upload: id }]);
    retryUpload(editor, id);
    expect(calls).toHaveLength(2);
    calls[1].resolve('/files/plan.pdf');
    await tick();
    expect(blocks(editor)).toMatchObject([{ src: '/files/plan.pdf' }]);
  });

  test('starts again by itself when the network returns, only then', async () => {
    const editor = fullEditor();
    const { calls, uploader } = manual();
    setOnline(true);
    insert(editor, uploader);
    calls[0].reject(new UploadError('Files up to 5 MB.'));
    await tick();
    setOnline(false);
    insert(editor, uploader);
    calls[1].reject(new TypeError('Failed to fetch'));
    await tick();
    setOnline(true);
    retryOfflineUploads(editor);
    expect(calls).toHaveLength(3);
    calls[2].resolve('/files/second.pdf');
    await tick();
    expect(blocks(editor)).toMatchObject([
      { src: '' },
      { src: '/files/second.pdf' },
    ]);
  });
});

describe('an upload that must not end up in the document', () => {
  test('ignores a late answer after cancel, and tells the host', async () => {
    const editor = fullEditor();
    const { calls, uploader } = manual();
    const id = insert(editor, uploader);
    cancelUpload(editor, id);
    expect(calls[0].signal.aborted).toBe(true);
    calls[0].progress(0.9);
    calls[0].resolve('/files/plan.pdf');
    await tick();
    expect(blocks(editor)).toMatchObject([{ src: '' }]);
  });

  test('never stores an unsafe address', async () => {
    const editor = fullEditor();
    insert(editor, async () => 'javascript:alert(1)');
    await tick();
    expect(blocks(editor)).toMatchObject([{ src: '' }]);
  });

  test('a removed editor stops every request', () => {
    const editor = fullEditor();
    const { calls, uploader } = manual();
    insert(editor, uploader);
    insert(editor, uploader);
    stopUploads(editor);
    expect(calls.map(({ signal }) => signal.aborted)).toEqual([true, true]);
  });
});

test('undo and redo keep the address of an upload that finished in between', async () => {
  const editor = fullEditor();
  const stop = registerHistory(editor, createEmptyHistoryState(), 0);
  const { calls, uploader } = manual();
  const id = insert(editor, uploader);
  // Another step before the upload ends leaves an old state without address.
  editor.update(
    () => void $getRoot().append($createFileNode({ src: '/b', name: 'b' })),
    {
      discrete: true,
      tag: HISTORY_PUSH_TAG,
    }
  );
  calls[0].resolve('/files/plan.pdf');
  await tick();
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  await tick();
  expect(blocks(editor)).toMatchObject([{ src: '', upload: id }]);
  // In a page the mutation listener in file-uploads.tsx does this.
  settleUpload(editor, id);
  await tick();
  expect(blocks(editor)).toMatchObject([{ src: '/files/plan.pdf' }]);
  editor.dispatchCommand(REDO_COMMAND, undefined);
  await tick();
  expect(blocks(editor)).toMatchObject([
    { src: '/files/plan.pdf' },
    { src: '/b' },
  ]);
  stop();
});

test('an address the document cannot keep names the rule, without the address', async () => {
  const errors = spyOn(console, 'error').mockImplementation(() => {});
  try {
    const editor = fullEditor();
    for (const url of ['uploads/plan.pdf?key=private', '/uploads/plan.pdf'])
      insert(editor, () => Promise.resolve(url));
    await tick();
    const said = errors.mock.calls.flat().join('\n');
    expect(errors).toHaveBeenCalledTimes(1);
    expect(said).toContain('starts with "https://" or with "/"');
    expect(said).not.toContain('private');
  } finally {
    errors.mockRestore();
  }
});
