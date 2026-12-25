import {
  $addUpdateTag,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  COMMAND_PRIORITY_LOW,
  createCommand,
  type LexicalEditor,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { warnOld } from './deprecation.ts';
import { isEditingArea } from './editing-area.ts';
import { isComposingKey } from './ime.ts';
import { letterOf } from './key-letter.ts';
import { hasCommandKey, isApplePlatform, isTouchScreen } from './platform.ts';

/** Selects the match a panel stopped at, once somebody searched or moved. */
const found = new WeakMap<LexicalEditor, () => void>();

export function setFound(editor: LexicalEditor, $select?: () => void) {
  if ($select) found.set(editor, $select);
  else found.delete(editor);
}

const FIND_COMMAND = createCommand<'find' | 'replace' | 'close'>(
  'FIND_COMMAND'
);

/** Opens the find bar. `replace` also shows the field for the new text. */
export function openFind(
  editor: LexicalEditor,
  options?: { replace?: boolean }
): boolean;
/** @deprecated Pass `{ replace: true }`. */
export function openFind(editor: LexicalEditor, replace: boolean): boolean;
export function openFind(
  editor: LexicalEditor,
  options: { replace?: boolean } | boolean = {}
): boolean {
  if (typeof options === 'boolean') {
    warnOld('openFind(editor, true)', 'openFind(editor, { replace: true })');
    return openFind(editor, { replace: options });
  }
  const action = options.replace ? 'replace' : 'find';
  return editor.dispatchCommand(FIND_COMMAND, action);
}

/** Closes the panel. Writing goes on at the match it stopped at, or at the caret. */
export function closeFind(editor: LexicalEditor) {
  const $select = found.get(editor);
  editor.dispatchCommand(FIND_COMMAND, 'close');
  const isEditable = editor.isEditable();
  if (isEditable && $select) {
    editor.update($select);
    editor.focus();
    return;
  }
  // The caret can be pages away, or missing: Lexical would put one at the end.
  // The reader stays in place, and on a phone without a caret the keyboard
  // stays closed.
  const hasCaret = editor.getEditorState().read(() => $getSelection() !== null);
  if (!isEditable || hasCaret || !isTouchScreen())
    editor.getRootElement()?.focus({ preventScroll: true });
  if (isEditable && hasCaret) editor.update($returnCaret);
}

/** The caret takes over again, and nobody is scrolled to it. */
export function $returnCaret() {
  $setSelection($getSelection()?.clone() ?? null);
  $addUpdateTag(SKIP_SCROLL_INTO_VIEW_TAG);
}

// A root listener also receives shortcuts while the document is read-only.
// Leave the browser shortcut alone if the host hasn't mounted the panel.
export function registerFindShortcut(editor: LexicalEditor) {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isEditingArea(root, event.target)) return;
      if (isComposingKey(event) || event.shiftKey) return;
      const key = letterOf(event);
      if (!hasCommandKey(event)) return;
      const replace = isApplePlatform()
        ? event.altKey && key === 'f'
        : !event.altKey && key === 'h';
      const find = !event.altKey && key === 'f';
      if ((find || replace) && openFind(editor, { replace }))
        event.preventDefault();
    };
    root.addEventListener('keydown', onKeyDown);
    return () => root.removeEventListener('keydown', onKeyDown);
  });
}

export interface SearchSession {
  id: number;
  text: string;
  replace: boolean;
  /** Bumped when the panel is already open and should take focus again. */
  focus: number;
}

// Highlight registry names are global to the document, so only one panel may be
// open across editors. Opening search elsewhere closes the previous panel.
let activeEditor: LexicalEditor | null = null;

function claimSearch(editor: LexicalEditor) {
  if (activeEditor && activeEditor !== editor) {
    activeEditor.dispatchCommand(FIND_COMMAND, 'close');
  }
  activeEditor = editor;
}

function releaseSearch(editor: LexicalEditor) {
  if (activeEditor === editor) activeEditor = null;
}

export const findSession = (editor: LexicalEditor) => openSession(editor, true);

/** For a gallery, where several panels stay open side by side. */
export const sharedFindSession = (editor: LexicalEditor) =>
  openSession(editor, false);

function openSession(editor: LexicalEditor, isExclusive: boolean) {
  let id = 0;
  let current: SearchSession | null = null;
  return {
    initialValueFn: () => null,
    subscribe: (notify: (value: SearchSession | null) => void) =>
      editor.registerCommand(
        FIND_COMMAND,
        (action) => {
          if (action === 'close') {
            current = null;
            releaseSearch(editor);
            notify(null);
            return true;
          }
          if (isExclusive) claimSearch(editor);
          if (current) {
            // Keep the query and the open panel; only take focus back.
            current = { ...current, focus: current.focus + 1 };
          } else {
            const selection = $getSelection();
            const selected = $isRangeSelection(selection)
              ? selection.getTextContent()
              : '';
            current = {
              id: ++id,
              text: /[\n\r\t]/.test(selected) ? '' : selected,
              replace: action === 'replace' && editor.isEditable(),
              focus: 0,
            };
          }
          notify(current);
          return true;
        },
        COMMAND_PRIORITY_LOW
      ),
  };
}
