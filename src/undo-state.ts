import type { HistoryExtensionOutput, HistoryState } from '@lexical/history';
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
const histories = new WeakMap<
  LexicalEditor,
  HistoryExtensionOutput['historyState']
>();

/**
 * Lexical only tells when this changes. A toolbar that appears later, for
 * example when a read-only document can be edited again, asks here.
 */
export const undoStateOf = (editor: LexicalEditor): UndoState | undefined =>
  states.get(editor);

/** The steps themselves, for `undo-steps.ts`, which arrives later. */
export const historyOf = (editor: LexicalEditor): HistoryState | undefined =>
  histories.get(editor)?.peek();

export function registerUndoState(
  editor: LexicalEditor,
  output?: Pick<HistoryExtensionOutput, 'historyState'>
): () => void {
  if (output) histories.set(editor, output.historyState);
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
