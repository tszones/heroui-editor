import {
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  type SerializedEditorState,
} from 'lexical';
import { $readMarkdown } from './document-io.ts';
import { $isEmptyDocument } from './empty-document.ts';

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

/** A saved document is a JSON object. Any other text is Markdown. */
export function isSavedDocument(text: string): boolean {
  return /^\s*\{\s*["}]/.test(text);
}

export function applyDefaultValue(
  editor: LexicalEditor,
  value: SerializedEditorState | string
): void {
  if (typeof value === 'string' && !isSavedDocument(value)) {
    editor.update(() => $readMarkdown(editor, value), {
      discrete: true,
      tag: [SEED_TAG, INITIAL_STATE_TAG],
    });
    return;
  }
  const json = typeof value === 'string' ? value : JSON.stringify(value);
  editor.setEditorState(editor.parseEditorState(json), {
    tag: INITIAL_STATE_TAG,
  });
}

export function applySeed(editor: LexicalEditor, seed: () => void): void {
  editor.update(() => $isEmptyDocument() && seed(), {
    tag: [SEED_TAG, INITIAL_STATE_TAG],
  });
}
