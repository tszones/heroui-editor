import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useState, useSyncExternalStore } from 'react';
import { isInitializationUpdate } from './editor-history.ts';

/** Stores the document. Rejecting shows the failed state with a retry. */
export type SaveDocument = (
  state: SerializedEditorState,
  signal: AbortSignal
) => Promise<unknown> | unknown;

export type SaveStatus = 'saved' | 'waiting' | 'saving' | 'failed';

interface SaveSnapshot {
  status: SaveStatus;
  /** Milliseconds, or undefined before the first save. */
  savedAt?: number;
}

export interface SaveState extends SaveSnapshot {
  /** Saves now, also after a failure. */
  save: () => void;
  /** Something next to the text changed, such as a title: save after the pause. */
  touch: () => void;
}

const initial: SaveSnapshot = { status: 'saved' };

/** Saves after a pause in typing, one request at a time. */
export class SaveStore {
  private snapshot = initial;
  private notify = () => {};
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: AbortController | null = null;

  constructor(
    private readonly editor: LexicalEditor,
    public options: { save?: SaveDocument; delay: number }
  ) {}

  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => initial;

  subscribe = (notify: () => void) => {
    this.notify = notify;
    const unregister = this.editor.registerUpdateListener(
      ({ dirtyElements, dirtyLeaves, prevEditorState, tags }) => {
        // The document that was opened is saved already.
        if (prevEditorState.isEmpty() || isInitializationUpdate(tags)) return;
        if (dirtyElements.size > 0 || dirtyLeaves.size > 0) this.touch();
      }
    );
    return () => {
      unregister();
      this.notify = () => {};
      // Leaving the page must not lose the last words.
      if (this.snapshot.status === 'waiting') this.save();
    };
  };

  touch = () => {
    if (!this.options.save) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(this.save, this.options.delay);
    this.publish({ ...this.snapshot, status: 'waiting' });
  };

  save = async () => {
    const { save } = this.options;
    if (!save) return;
    clearTimeout(this.timer);
    this.running?.abort();
    const running = new AbortController();
    this.running = running;
    this.publish({ ...this.snapshot, status: 'saving' });
    let status: SaveStatus = 'saved';
    try {
      await save(this.editor.getEditorState().toJSON(), running.signal);
    } catch {
      status = 'failed';
    }
    // Newer words are already on their way.
    if (running.signal.aborted || this.snapshot.status === 'waiting') return;
    const savedAt = status === 'saved' ? Date.now() : this.snapshot.savedAt;
    this.publish({ status, savedAt });
  };

  private publish(next: SaveSnapshot) {
    this.snapshot = next;
    this.notify();
  }
}

export interface SaveStateOptions {
  /**
   * Milliseconds without typing before the document is saved.
   * @default 1000
   */
  delay?: number;
}

/** Saves the document while somebody writes and tells how that is going. */
export function useSaveState(
  save?: SaveDocument,
  { delay = 1000 }: SaveStateOptions = {}
): SaveState {
  const [editor] = useLexicalComposerContext();
  const [store] = useState(() => new SaveStore(editor, { save, delay }));
  store.options = { save, delay };
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
  return { ...snapshot, save: store.save, touch: store.touch };
}
