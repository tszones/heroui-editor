import type { SerializedEditorState } from 'heroui-editor/runtime';
import type { Note } from './notes';

export type AutosaveState = {
  status: 'unchanged' | 'saved' | 'waiting' | 'saving' | 'failed' | 'conflict';
  /** During a conflict: what somebody else saved. */
  theirs?: Note;
};

type Save = (note: Note) => Promise<{ version: number } | { theirs: Note }>;

const pauseAfterTyping = 800;
const pauseBeforeRetry = 5000;

/** Asks before the page closes with unsaved text, and saves when it is hidden. */
function watchPage(isUnsaved: () => boolean, save: () => void) {
  function handleLeave(event: BeforeUnloadEvent) {
    if (isUnsaved()) event.preventDefault();
  }
  function handleHide() {
    if (document.visibilityState === 'hidden') save();
  }
  window.addEventListener('beforeunload', handleLeave);
  document.addEventListener('visibilitychange', handleHide);
  return () => {
    window.removeEventListener('beforeunload', handleLeave);
    document.removeEventListener('visibilitychange', handleHide);
  };
}

/** Saves one document at a time, always the latest, and retries on failure. */
export function createAutosave(openedVersion: number, save: Save) {
  let version = openedVersion;
  let unsaved: SerializedEditorState | undefined;
  let isSaving = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let state: AutosaveState = { status: 'unchanged' };
  const listeners = new Set<() => void>();

  function show(next: AutosaveState) {
    state = next;
    for (const listener of listeners) listener();
  }

  /** A failure stays on screen until a save works. */
  function showProgress(status: 'waiting' | 'saving') {
    if (state.status !== 'failed') show({ status });
  }

  function saveAfter(pause: number) {
    clearTimeout(timer);
    timer = setTimeout(saveNow, pause);
  }

  async function saveNow() {
    clearTimeout(timer);
    if (!unsaved || isSaving || state.theirs) return;
    const content = unsaved;
    unsaved = undefined;
    isSaving = true;
    showProgress('saving');
    const result = await save({ content, version }).catch(() => undefined);
    isSaving = false;
    if (result && 'version' in result) {
      version = result.version;
      show({ status: unsaved ? 'waiting' : 'saved' });
      if (unsaved) saveAfter(pauseAfterTyping);
      return;
    }
    unsaved ??= content;
    if (result) show({ status: 'conflict', theirs: result.theirs });
    else {
      show({ status: 'failed' });
      saveAfter(pauseBeforeRetry);
    }
  }

  return {
    change(content: SerializedEditorState) {
      unsaved = content;
      if (state.theirs) return;
      showProgress('waiting');
      saveAfter(pauseAfterTyping);
    },
    keepMine() {
      version = state.theirs?.version ?? version;
      show({ status: 'waiting' });
      void saveNow();
    },
    takeTheirs() {
      version = state.theirs?.version ?? version;
      unsaved = undefined;
      show({ status: 'saved' });
    },
    getState: () => state,
    /** Watches the page while the editor is on it, and saves when it leaves. */
    subscribe(listener: () => void) {
      listeners.add(listener);
      const stopWatching = watchPage(
        () => Boolean(unsaved) || isSaving,
        saveNow
      );
      return () => {
        listeners.delete(listener);
        stopWatching();
        void saveNow();
      };
    },
  };
}
