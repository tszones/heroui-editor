import { $isTableSelection } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $isNodeSelection,
  $isRangeSelection,
  type LexicalEditor,
} from 'lexical';
import { clearBlockSelection } from './block-selection.ts';
import { $returnCaret } from './find-command.ts';
import { letterOf } from './key-letter.ts';
import { isTouchScreen } from './platform.ts';
import { $isBlockSelection } from './selected-blocks.ts';
import { isOutOfView } from './window-area.ts';

const hasBlocks = (editor: LexicalEditor) =>
  $isBlockSelection(editor.getEditorState()._selection);

/** Whether cells of a table are selected, and not text. */
export const hasCells = (editor: LexicalEditor) =>
  $isTableSelection(editor.getEditorState()._selection);

/** Goes back to the document: to the caret, or to a selected image, block or cell. */
export function focusDocument(editor: LexicalEditor): void {
  const root = editor.getRootElement();
  if (!root || !editor.isEditable()) return;
  const isCells = hasCells(editor);
  // Lexical moves the focus together with a caret, and these have none.
  if (!isCells && !$isNodeSelection(editor.getEditorState()._selection)) {
    editor.focus();
    return;
  }
  // A finger has no use for keys, and the focus would bring up a keyboard.
  if (isTouchScreen()) return;
  root.focus({ preventScroll: true });
  // The browser adds a caret at the start of the document.
  if (isCells) root.ownerDocument.getSelection()?.removeAllRanges();
}

/**
 * For a menu that opens now: gives the focus back once it closes. Far from the
 * caret the reader stays there, unless the menu moved the caret.
 */
export function rememberPlace(editor: LexicalEditor): () => void {
  const root = editor.getRootElement();
  const { _selection: before } = editor.getEditorState();
  const line = $isRangeSelection(before)
    ? editor.getElementByKey(before.anchor.key)
    : null;
  const isAway =
    root && line && isOutOfView(root, line.getBoundingClientRect());
  return () => {
    const { _selection: now } = editor.getEditorState();
    if (!isAway || !now || !before?.is(now)) return focusDocument(editor);
    if (!editor.isEditable()) return;
    root.focus({ preventScroll: true });
    editor.update($returnCaret);
  };
}

/**
 * Selected blocks have no caret, but browsers put one at the start of any
 * editable element with the focus, and an input method would write there. So
 * the document keeps the focus and the keys, and stops being editable until
 * the caret comes back.
 */
export function registerBlockFocus(editor: LexicalEditor): () => void {
  let held: { root: HTMLElement; tabIndex: string | null } | null = null;
  let isPressed = false;

  const release = () => {
    if (!held) return;
    const { root, tabIndex } = held;
    held = null;
    root.contentEditable = String(editor.isEditable());
    if (tabIndex === null) root.removeAttribute('tabindex');
    else root.setAttribute('tabindex', tabIndex);
  };
  const sync = () => {
    const root = editor.getRootElement();
    const isFocused = root && root.ownerDocument.activeElement === root;
    if (isPressed || !isFocused || !hasBlocks(editor)) {
      release();
      return;
    }
    if (held) return;
    held = { root, tabIndex: root.getAttribute('tabindex') };
    root.tabIndex = 0;
    root.contentEditable = 'false';
    root.ownerDocument.getSelection()?.removeAllRanges();
  };
  // The browser places the caret for a press, and only in an editable element.
  const onPress = () => {
    isPressed = true;
    release();
  };
  const onRelease = () => {
    isPressed = false;
    setTimeout(sync, 0);
  };
  // Safari sends a paste event only where text can go, so it gets a caret.
  const onKeyDown = (event: KeyboardEvent) => {
    if (!held || !(event.metaKey || event.ctrlKey)) return;
    if (letterOf(event) !== 'v') return;
    const { root } = held;
    release();
    root.ownerDocument.getSelection()?.collapse(root, 0);
  };
  let events = new AbortController();
  return mergeRegister(
    editor.registerRootListener((root) => {
      events.abort();
      release();
      if (!root) return;
      events = new AbortController();
      const options = { signal: events.signal, capture: true };
      const { ownerDocument: page } = root;
      root.addEventListener('focus', sync, options);
      root.addEventListener('blur', sync, options);
      root.addEventListener('keyup', sync, options);
      root.addEventListener('keydown', onKeyDown, options);
      root.addEventListener('pointerdown', onPress, options);
      page.addEventListener('pointerup', onRelease, options);
      page.addEventListener('pointercancel', onRelease, options);
    }),
    editor.registerUpdateListener(sync),
    () => {
      events.abort();
      release();
    }
  );
}

/** Scrolls to the end of the selection that the keyboard moves. */
export function revealSelected(editor: LexicalEditor): void {
  const { _selection: selection } = editor.getEditorState();
  if ($isBlockSelection(selection))
    editor.getElementByKey(selection.head)?.scrollIntoView({
      block: 'nearest',
    });
}

const takesText = 'input, textarea, select, [contenteditable="true"]';
const overlays = '[role="dialog"], [role="menu"], [role="listbox"]';

/** Selected blocks are let go once the focus moves on to something else. */
export function watchBlockFocus(
  editor: LexicalEditor,
  container: HTMLElement,
  signal: AbortSignal
): void {
  const onFocusOut = ({ relatedTarget: next }: FocusEvent) => {
    if (!hasBlocks(editor)) return;
    if (next instanceof Element) {
      const isElsewhere =
        !container.contains(next) &&
        !next.closest(overlays) &&
        next.matches(takesText);
      if (isElsewhere) clearBlockSelection(editor);
      return;
    }
    // Nothing got the focus: a click on the page, or another window.
    setTimeout(() => {
      const { activeElement, body } = container.ownerDocument;
      if (container.ownerDocument.hasFocus() && activeElement === body)
        clearBlockSelection(editor);
    }, 0);
  };
  container.addEventListener('focusout', onFocusOut, { signal });
}
