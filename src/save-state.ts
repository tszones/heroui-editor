import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useMemo, useSyncExternalStore } from 'react';
import { isInitializationUpdate } from './editor-history.ts';
import {
  type EditorInstanceOptions,
  useEditorInstance,
} from './use-editor-instance.ts';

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

/** A request that never ends does not hold up the next one for ever. */
const PATIENCE = 10_000;

async function settled(request: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, PATIENCE);
  });
  await Promise.race([request, limit]);
  clearTimeout(timer);
}

/** Saves after a pause in typing, one request at a time. */
export class SaveStore {
  private snapshot = initial;
  private notify = () => {};
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: { stop: AbortController; done: Promise<void> } | null = null;

  options: { save?: SaveDocument; delay?: number } = {};

  constructor(private readonly editor: LexicalEditor) {}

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
      const { status } = this.snapshot;
      if (status === 'waiting' || status === 'failed') this.save();
    };
  };

  touch = () => {
    if (!this.options.save) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(this.save, this.options.delay);
    this.publish({ ...this.snapshot, status: 'waiting' });
  };

  save = (): void => {
    const { save } = this.options;
    if (!save) return;
    clearTimeout(this.timer);
    const before = this.running;
    before?.stop.abort();
    const stop = new AbortController();
    this.publish({ ...this.snapshot, status: 'saving' });
    this.running = { stop, done: this.run(save, stop.signal, before?.done) };
  };

  private async run(
    save: SaveDocument,
    signal: AbortSignal,
    before?: Promise<void>
  ) {
    // A request that goes on after `abort` would write older words over these.
    if (before) await settled(before);
    if (signal.aborted) return;
    let status: SaveStatus = 'saved';
    try {
      await save(this.editor.getEditorState().toJSON(), signal);
    } catch {
      status = 'failed';
    }
    if (this.running?.stop.signal === signal) this.running = null;
    // Newer words are already on their way.
    if (signal.aborted || this.snapshot.status === 'waiting') return;
    const savedAt = status === 'saved' ? Date.now() : this.snapshot.savedAt;
    this.publish({ status, savedAt });
  }

  private publish(next: SaveSnapshot) {
    this.snapshot = next;
    this.notify();
  }
}

export interface SaveStateOptions extends EditorInstanceOptions {
  /**
   * Milliseconds without typing before the document is saved.
   * @default 1000
   */
  delay?: number;
}

/**
 * Saves the document while somebody writes and tells how that is going. Use it
 * inside `Editor`, or pass the instance as `editor`.
 */
export function useSaveState(
  save?: SaveDocument,
  { delay = 1000, ...options }: SaveStateOptions = {}
): SaveState {
  const editor = useEditorInstance('useSaveState', options);
  const store = useMemo(() => new SaveStore(editor), [editor]);
  store.options = { save, delay };
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
  return { ...snapshot, save: store.save, touch: store.touch };
}
