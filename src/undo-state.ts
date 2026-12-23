import {
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  mergeRegister,
} from 'lexical';

export interface UndoState {
  canUndo: boolean;
  canRedo: boolean;
}

const states = new WeakMap<LexicalEditor, UndoState>();

/**
 * Lexical only tells when this changes. A toolbar that appears later, for
 * example when a read-only document can be edited again, asks here.
 */
export const undoStateOf = (editor: LexicalEditor): UndoState | undefined =>
  states.get(editor);

export function registerUndoState(editor: LexicalEditor): () => void {
  const state: UndoState = { canUndo: false, canRedo: false };
  states.set(editor, state);
  return mergeRegister(
    editor.registerCommand(
      CAN_UNDO_COMMAND,
      (canUndo) => {
        state.canUndo = canUndo;
        return false;
      },
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      CAN_REDO_COMMAND,
      (canRedo) => {
        state.canRedo = canRedo;
        return false;
      },
      COMMAND_PRIORITY_LOW
    )
  );
}
