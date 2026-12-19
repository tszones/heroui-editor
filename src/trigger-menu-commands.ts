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
}

export function registerTriggerMenuCommands(
  editor: LexicalEditor,
  actions: TriggerMenuActions
) {
  const handle =
    (action: () => void, prevent = true, needsItems = false) =>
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
      // Tab keeps its native focus navigation and downstream indentation behavior.
      return prevent;
    };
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
      handle(actions.select, true, true),
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      handle(actions.close),
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_TAB_COMMAND,
      handle(actions.close, false),
      COMMAND_PRIORITY_CRITICAL
    )
  );
}
