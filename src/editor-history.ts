import {
  COLLABORATION_TAG,
  HISTORIC_TAG,
  HISTORY_MERGE_TAG,
  PASTE_TAG,
  type LexicalEditor,
  type SerializedEditorState,
} from 'lexical';
import { $isEmptyDocument } from './empty-document.ts';

export const IMPORT_TAG = 'heroui-editor:import';
export const SEED_TAG = 'heroui-editor:seed';

/**
 * Initial document content is the baseline for undo, not an edit to undo.
 * Lexical's history plugin merges updates carrying this tag into the current
 * history entry instead of pushing the previous state onto the undo stack.
 */
export const INITIAL_STATE_TAG = HISTORY_MERGE_TAG;

/** An edit that joins the undo step before it. Hosts still have to save it. */
export const CONTINUED_EDIT_TAG = 'heroui-editor:continued-edit';

export function isInitializationUpdate(tags: ReadonlySet<string>): boolean {
  if (tags.has(CONTINUED_EDIT_TAG)) return false;
  return tags.has(HISTORY_MERGE_TAG) || tags.has(SEED_TAG);
}

/** Replacing text from another source must not arm typing shortcuts. */
export function isRestoredText(tags: ReadonlySet<string>): boolean {
  return (
    tags.has(IMPORT_TAG) ||
    tags.has(HISTORIC_TAG) ||
    tags.has(PASTE_TAG) ||
    tags.has(COLLABORATION_TAG) ||
    isInitializationUpdate(tags)
  );
}

export function applyInitialState(
  editor: LexicalEditor,
  state: SerializedEditorState | string
): void {
  const json = typeof state === 'string' ? state : JSON.stringify(state);
  editor.setEditorState(editor.parseEditorState(json), {
    tag: INITIAL_STATE_TAG,
  });
}

export function applySeed(editor: LexicalEditor, seed: () => void): void {
  editor.update(() => $isEmptyDocument() && seed(), {
    tag: [SEED_TAG, INITIAL_STATE_TAG],
  });
}
