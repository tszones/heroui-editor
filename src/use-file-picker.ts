'use client';

import { LexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { LexicalEditor } from 'lexical';
import { useCallback, useContext, useState } from 'react';
import type { FileUploader } from './file-source.ts';
import { FileUploadContext } from './image-upload-context.ts';
import { holdMessage } from './unstored-files.ts';
import { useLatest } from './use-latest.ts';

export interface FilePicker {
  /** `failed` when a file of the last choice did not arrive. */
  status: 'idle' | 'busy' | 'failed';
  /** Opens the file dialog. Call it right in a press. */
  pick: () => void;
}

interface Choice {
  /** What the dialog offers, for example `audio/*`. */
  accept: string;
  isSingle?: boolean;
}

/** Safari forgets an input that nothing holds on to, and its files with it. */
let asking: HTMLInputElement | null = null;

function chooseFiles(
  { accept, isSingle }: Choice,
  onChoose: (files: File[]) => void
): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.multiple = !isSingle;
  input.onchange = () => onChoose(Array.from(input.files ?? []));
  asking = input;
  asking.click();
}

/**
 * Stores the chosen files and passes on their addresses, in the same order. A
 * message waits until the block has them. False when one did not arrive.
 */
export async function storeFiles(
  editor: LexicalEditor | undefined,
  upload: FileUploader,
  files: readonly File[],
  onDone: (addresses: string[]) => void
): Promise<boolean> {
  const release = editor && holdMessage(editor);
  try {
    const { signal } = new AbortController();
    const sent = await Promise.allSettled(
      files.map(async (file) => upload(file, signal, () => {}))
    );
    const done = sent.flatMap((entry) =>
      entry.status === 'fulfilled' ? [entry.value] : []
    );
    if (done.length > 0) onDone(done);
    return done.length === files.length;
  } finally {
    release?.();
  }
}

/** `onDone` gets the addresses in the order the files were chosen. */
export function usePicker(
  upload: FileUploader | undefined,
  { accept, isSingle = false }: Choice,
  onDone: (addresses: string[]) => void
): FilePicker | undefined {
  const [status, setStatus] = useState<FilePicker['status']>('idle');
  const latest = useLatest(onDone);
  const editor = useContext(LexicalComposerContext)?.[0];
  const pick = useCallback(() => {
    if (!upload) return;
    chooseFiles({ accept, isSingle }, async (files) => {
      setStatus('busy');
      const pass = (addresses: string[]) => latest.current(addresses);
      const isComplete = await storeFiles(editor, upload, files, pass);
      setStatus(isComplete ? 'idle' : 'failed');
    });
  }, [editor, upload, accept, isSingle, latest]);
  return upload && { status, pick };
}

/**
 * One file for a block of your own, such as a recording, stored with the
 * `uploadFile` of the editor. Undefined without it and in `DocumentReader`.
 */
export function useFilePicker(
  accept: string,
  onDone: (address: string) => void
): FilePicker | undefined {
  const upload = useContext(FileUploadContext);
  return usePicker(upload, { accept, isSingle: true }, ([address]) =>
    onDone(address)
  );
}
