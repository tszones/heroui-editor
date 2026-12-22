import {
  Editor,
  EmptyDocument,
  type EmptyDocumentActions,
  type SaveDocument,
  type SaveStateOptions,
  type SaveStatus,
  useSaveState,
} from 'heroui-editor';
import { save } from './your-app.ts';

// #region useSaveState SaveState SaveStateOptions
const options: SaveStateOptions = { delay: 2000 };

/** Place it inside `Editor`. */
export function SaveButton() {
  const saving = useSaveState((state) => save(state), options);
  return (
    <button type="button" onClick={saving.save}>
      {saving.status === 'failed' ? 'Try again' : 'Save now'}
    </button>
  );
}
// #endregion

// #region SaveDocument
export const saveNote: SaveDocument = async (state, signal) => {
  const body = JSON.stringify(state);
  const response = await fetch('/api/note', { method: 'PUT', body, signal });
  if (!response.ok) throw new Error('Not saved');
};
// #endregion

// #region SaveStatus
export const words: Record<SaveStatus, string> = {
  saved: 'Saved',
  waiting: 'Saving…',
  saving: 'Saving…',
  failed: 'Try again',
};
// #endregion

// #region EmptyDocument
export const editorWithTemplates = (
  <Editor>
    <EmptyDocument className="p-4">
      {(actions) => <Templates {...actions} />}
    </EmptyDocument>
  </Editor>
);
// #endregion

// #region EmptyDocumentActions
export function Templates({ start, fill }: EmptyDocumentActions) {
  return (
    <>
      <button type="button" onClick={() => start('bullet')}>
        List
      </button>
      <button type="button" onClick={() => fill('# Agenda\n\n- ')}>
        Meeting
      </button>
    </>
  );
}
// #endregion
