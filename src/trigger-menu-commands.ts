import { mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_CRITICAL,
  KEY_ARROW_DOWN_COMMAND,
  KEY_ARROW_LEFT_COMMAND,
  KEY_ARROW_RIGHT_COMMAND,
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
  /** Left and right belong to the text unless the menu has a use for them. */
  moveSideways: (direction: 'left' | 'right') => boolean;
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

function sidewaysHandler(
  editor: LexicalEditor,
  actions: TriggerMenuActions,
  direction: 'left' | 'right'
) {
  return (event: KeyboardEvent) => {
    if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey)
      return false;
    if (!editor.isEditable() || isComposingKey(event) || !actions.isOpen())
      return false;
    const handled = actions.moveSideways(direction);
    if (handled) event.preventDefault();
    return handled;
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
      KEY_ARROW_LEFT_COMMAND,
      sidewaysHandler(editor, actions, 'left'),
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_ARROW_RIGHT_COMMAND,
      sidewaysHandler(editor, actions, 'right'),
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
      (event) => {
        const isClosed = handle(actions.close)(event);
        // A dialog around the editor closes with the next Escape.
        if (isClosed) event.stopPropagation();
        return isClosed;
      },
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
