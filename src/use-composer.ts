import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useEditorValue } from './block-editor-parts.tsx';
import { type ComposerOptions, ComposerStore } from './composer-store.ts';
import { $isBlankDocument } from './empty-document.ts';
import { hasUnstoredFiles, subscribeToFiles } from './unstored-files.ts';
import { useLatest } from './use-latest.ts';

export type { ComposerMessage, ComposerOptions } from './composer-store.ts';

export interface ComposerState {
  /** False while there is nothing to send, or files are still on their way. */
  canSend: boolean;
  isBlank: boolean;
  isSending: boolean;
  /** What `onSend` rejected with, until the next try. */
  error: unknown;
  send: () => void;
  /** Aborts the signal `onSend` got. */
  stop: () => void;
}

/**
 * Everything between writing a message and sending it: the send key, a draft
 * that survives closing the page, files, and what happens when it fails. Use it
 * in a child of the editor.
 */
export function useComposer(options: ComposerOptions): ComposerState {
  const { draft, attachments, isDisabled = false } = options;
  const [editor] = useLexicalComposerContext();
  const latest = useLatest(options);
  const [store] = useState(() => new ComposerStore(editor, latest));
  const files = attachments?.store;
  const connect = useCallback(
    (listener: () => void) => store.connect(listener, draft, files),
    [store, draft, files]
  );
  const status = useSyncExternalStore(
    connect,
    store.getSnapshot,
    store.getSnapshot
  );
  const subscribe = useCallback(
    (listener: () => void) => subscribeToFiles(editor, listener),
    [editor]
  );
  const isWaiting = useSyncExternalStore(
    subscribe,
    () => hasUnstoredFiles(editor),
    () => false
  );
  const isBlank = useEditorValue($isBlankDocument);
  const hasFiles = (attachments?.items.length ?? 0) > 0;
  const isReady = !isWaiting && (attachments?.isReady ?? true);
  return {
    canSend:
      !isDisabled && !status.isSending && isReady && (!isBlank || hasFiles),
    isBlank,
    ...status,
    send: store.send,
    stop: store.stop,
  };
}
