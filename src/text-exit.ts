import { $isCodeNode } from '@lexical/code';
import { $isListItemNode } from '@lexical/list';
import { $isTableCellNode } from '@lexical/table';
import { $findMatchingParent, mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  $isNodeSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_BEFORE_EDITOR,
  COMMAND_PRIORITY_CRITICAL,
  COMMAND_PRIORITY_EDITOR,
  KEY_DOWN_COMMAND,
  KEY_ESCAPE_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { selectsBlocks } from './block-escape.ts';
import { controlOf } from './control-of.ts';
import { stepPast } from './focus-step.ts';
import { isComposingKey } from './ime.ts';
import { letterOf } from './key-letter.ts';
import { isShortcut } from './shortcuts.tsx';
import { controlsOf, hasOwnKeys } from './text-controls.ts';

/** Lists, tables and code use Tab for themselves. */
function $usesTab(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return false;
  const user = $findMatchingParent(
    selection.anchor.getNode(),
    (node) =>
      $isListItemNode(node) || $isTableCellNode(node) || $isCodeNode(node)
  );
  return user !== null;
}

/**
 * Shortcuts still work on a control. Every other key is for the control, and in
 * a field "select all" means its text, not the document.
 */
const isForControl = (event: KeyboardEvent) =>
  !(event.ctrlKey || event.metaKey) ||
  event.key.length > 1 ||
  (letterOf(event) === 'a' &&
    (event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement));

const isForHistory = (event: KeyboardEvent) =>
  isShortcut('undo', event) ||
  isShortcut('redo', event) ||
  letterOf(event) === 'y';

/** A field has its own Select all, Bold and the like. Undo is for both. */
const isForField = (control: HTMLElement, event: KeyboardEvent) =>
  control.matches('input, textarea, select') && !isForHistory(event);

/**
 * Tab leaves the text and passes the buttons inside it. After Escape it goes
 * to the buttons of the block first, and it also leaves a list, a table and
 * code. `onRelease` runs when Escape takes Tab away from one of those.
 */
export function registerTextExit(
  editor: LexicalEditor,
  onRelease: () => void
): () => void {
  let isReleased = false;
  const leave = (event: KeyboardEvent, controls: HTMLElement[]) => {
    const root = editor.getRootElement();
    if (!root) return false;
    const next = event.shiftKey ? undefined : controls[0];
    if (next) {
      event.preventDefault();
      next.focus();
    } else stepPast(root, event.shiftKey);
    return true;
  };
  return mergeRegister(
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => {
        const root = editor.getRootElement();
        if (hasOwnKeys(root, event.target))
          return isForControl(event) || !isForHistory(event);
        const control = controlOf(root, event.target);
        if (control) return isForControl(event) || isForField(control, event);
        if (event.key === 'Shift') return false;
        const isLeaving = isReleased && event.key === 'Tab';
        isReleased = false;
        return isLeaving && leave(event, controlsOf(editor));
      },
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_TAB_COMMAND,
      (event) => {
        if (!editor.isEditable()) return false;
        // A file or picture, clicked or reached with an arrow key, or whole blocks.
        const isBlock = $isNodeSelection($getSelection());
        return leave(event, isBlock ? controlsOf(editor) : []);
      },
      COMMAND_PRIORITY_EDITOR
    ),
    editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      (event) => {
        if (isComposingKey(event) || !editor.isEditable()) return false;
        // There Escape selects the block, and Tab goes on from it.
        if (selectsBlocks(editor)) return false;
        isReleased = true;
        if ($usesTab()) {
          // A dialog around the editor closes with the next Escape.
          event.preventDefault();
          event.stopPropagation();
          onRelease();
        }
        return true;
      },
      COMMAND_PRIORITY_BEFORE_EDITOR
    )
  );
}
