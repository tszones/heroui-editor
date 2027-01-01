import {
  $getPreviousSelection,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $onUpdate,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  REDO_COMMAND,
  type TextFormatType,
} from 'lexical';
import { isShortcut } from './shortcuts.tsx';
import { historyOf } from './undo-state.ts';

const formats = [
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'code',
] as const;

/**
 * A keydown can pick up the last Shift+Arrow move before selectionchange.
 * History still has the previous range. Save the one about to be formatted,
 * before formatting splits text nodes, only on this shortcut's new undo step.
 */
function $captureFormatRange(editor: LexicalEditor) {
  const selection = $getSelection();
  if (
    !$isRangeSelection(selection) ||
    selection.isCollapsed() ||
    selection.is($getPreviousSelection()) ||
    editor.isComposing() ||
    // After a document edit those points may not exist in the undo state.
    $getRoot().isDirty()
  )
    return;
  const history = historyOf(editor);
  if (!history) return;
  const before = editor.getEditorState();
  const top = history.undoStack.at(-1);
  // Undo/redo leaves the historic entry intact, but Lexical edits a clone.
  // Accept that entry only if it holds the identical immutable document.
  const current = history.current;
  const range = selection.clone();
  const restore = () => {
    const entry = history.undoStack.at(-1);
    if (entry?.editor !== editor || entry === top) return;
    const state = entry.editorState;
    if (state !== before) {
      if (
        current?.editor !== editor ||
        current.editorState !== state ||
        state._nodeMap.size !== before._nodeMap.size
      )
        return;
      for (const [key, node] of state._nodeMap)
        if (node !== before._nodeMap.get(key)) return;
    }
    entry.editorState = state.clone(range);
  };
  return (format: TextFormatType) => {
    // A format limit can consume the command. Check the toggle now, before
    // an unrelated edit in the same update can push its own undo step.
    if (
      $getRoot().isDirty() &&
      selection.hasFormat(format) !== range.hasFormat(format)
    )
      $onUpdate(restore);
  };
}

/**
 * Registers the inline-format shortcuts the toolbar advertises. Lexical's
 * rich-text extension no longer binds these itself, so the editor owns them.
 */
export function registerTextShortcuts(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      // Lexical has the other keys for this. On an Arabic keyboard Shift and Z
      // type a sign, which it takes for another shortcut.
      if (event.key === '~' && isShortcut('redo', event)) {
        event.preventDefault();
        return editor.dispatchCommand(REDO_COMMAND, undefined);
      }
      const format = formats.find((id) => isShortcut(id, event));
      if (!format) return false;
      event.preventDefault();
      const keepRange = $captureFormatRange(editor);
      editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
      keepRange?.(format);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
