import { mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_CRITICAL,
  KEY_ARROW_DOWN_COMMAND,
  KEY_ARROW_UP_COMMAND,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { isComposingKey } from './ime.ts';

export interface TriggerMenuActions {
  isOpen: () => boolean;
  hasItems: () => boolean;
  move: (delta: number) => void;
  select: () => void;
  close: () => void;
  selectOnTab: () => boolean;
  allowShiftEnter: () => boolean;
}

function menuKeyHandler(editor: LexicalEditor, actions: TriggerMenuActions) {
  return (action: () => void, prevent = true, needsItems = false) =>
    (event: KeyboardEvent | null) => {
      if (
        !editor.isEditable() ||
        editor.isComposing() ||
        event?.isComposing ||
        (event && isComposingKey(event)) ||
        !actions.isOpen() ||
        (needsItems && !actions.hasItems())
      )
        return false;
      if (prevent) event?.preventDefault();
      action();
      return prevent;
    };
}

export function registerTriggerMenuCommands(
  editor: LexicalEditor,
  actions: TriggerMenuActions
) {
  const handle = menuKeyHandler(editor, actions);
  return mergeRegister(
    editor.registerCommand(
      KEY_ARROW_DOWN_COMMAND,
      handle(() => actions.move(1), true, true),
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_ARROW_UP_COMMAND,
      handle(() => actions.move(-1), true, true),
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event) =>
        event?.shiftKey && !actions.allowShiftEnter()
          ? false
          : handle(actions.select, true, true)(event),
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      handle(actions.close),
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_TAB_COMMAND,
      (event) =>
        actions.selectOnTab() && actions.hasItems()
          ? handle(actions.select)(event)
          : handle(actions.close, false)(event),
      COMMAND_PRIORITY_CRITICAL
    )
  );
}
