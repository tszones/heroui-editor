import {
  $getNearestNodeFromDOMNode,
  $getSelection,
  IS_FIREFOX,
  type LexicalEditor,
} from 'lexical';
import { focusDocument } from './block-focus.ts';
import { $selectionBlocks } from './block-range.ts';
import { $isBlockSelection, $selectBlocks } from './block-selection.ts';
import { $blockAt } from './block-tree.ts';
import { isTabbing, stepPast, tabbableIn } from './focus-step.ts';
import { returnToEditor } from './return-to-editor.ts';

/** A button or a field inside the text, such as the language of a code block. */
export function controlOf(
  root: HTMLElement | null,
  target: EventTarget | null
): HTMLElement | null {
  if (!root || !(target instanceof HTMLElement) || target === root) return null;
  // A nested editor has keys of its own.
  if (target.closest('[data-lexical-editor]') !== root) return null;
  return target.isContentEditable ? null : target;
}

/**
 * True inside a part of a block that has the attribute of an editor. It moves
 * the focus and handles keys itself.
 */
export function hasOwnKeys(
  root: HTMLElement | null,
  target: EventTarget | null
): boolean {
  if (!root || !(target instanceof HTMLElement) || target === root)
    return false;
  return (
    root.contains(target) && target.closest('[data-lexical-editor]') !== root
  );
}

/** Firefox never moves the focus to a link inside editable content. */
const takesFocus = (item: HTMLElement) =>
  !(item.isContentEditable || (IS_FIREFOX && item.matches('a')));

/** Controls that belong to the selected blocks, or to the one around a node. */
export function controlsOf(editor: LexicalEditor, near?: Node): HTMLElement[] {
  const keys = editor.read(() => {
    if (!near) return $selectionBlocks().map((block) => block.getKey());
    const block = $blockAt($getNearestNodeFromDOMNode(near));
    return block ? [block.getKey()] : [];
  });
  return keys.flatMap((key) => {
    const element = editor.getElementByKey(key);
    return element ? tabbableIn(element).filter(takesFocus) : [];
  });
}

/** From a control in the text back to the block it belongs to. */
function returnToBlock(editor: LexicalEditor, control: HTMLElement): void {
  editor.update(
    () => {
      const block = $blockAt($getNearestNodeFromDOMNode(control));
      const selection = $getSelection();
      if (block && (!selection || $isBlockSelection(selection)))
        $selectBlocks([block]);
    },
    { discrete: true }
  );
  if ($isBlockSelection(editor.getEditorState()._selection))
    focusDocument(editor);
  else returnToEditor(editor);
}

/** Tab, Shift+Tab and Escape on a control inside the text. */
function onControlKey(
  editor: LexicalEditor,
  root: HTMLElement,
  event: KeyboardEvent
): void {
  const control = controlOf(root, event.target);
  if (!control || event.defaultPrevented || !editor.isEditable()) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    returnToBlock(editor, control);
    return;
  }
  if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey)
    return;
  const controls = controlsOf(editor, control);
  const next = controls[controls.indexOf(control) + (event.shiftKey ? -1 : 1)];
  if (!next && !event.shiftKey) {
    stepPast(root, false);
    return;
  }
  event.preventDefault();
  if (next) next.focus();
  else returnToBlock(editor, control);
}

/** Moves between the controls of one block, and back to its text. */
export function registerTextControls(editor: LexicalEditor): () => void {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const events = new AbortController();
    const { signal } = events;
    const { ownerDocument: page } = root;
    isTabbing(page);
    root.addEventListener(
      'keydown',
      (event) => onControlKey(editor, root, event),
      { signal }
    );
    // Shift+Tab from below comes to the text, not to its last button.
    root.addEventListener(
      'focusin',
      ({ target, relatedTarget }) => {
        const isInside =
          relatedTarget instanceof Node && root.contains(relatedTarget);
        if (isInside || !controlOf(root, target) || !editor.isEditable())
          return;
        if (isTabbing(page)) returnToEditor(editor);
      },
      { signal }
    );
    return () => events.abort();
  });
}
