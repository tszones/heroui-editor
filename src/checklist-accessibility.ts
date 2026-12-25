import {
  $getTaskListItemChecked,
  $isListItemNode,
  $setTaskListItemChecked,
} from '@lexical/list';
import {
  $getNearestNodeFromDOMNode,
  $getSelection,
  $isRangeSelection,
  type LexicalEditor,
} from 'lexical';

import { isComposingKey } from './ime.ts';

const itemSelector = 'li[data-editor-checklist-item]';
const boxSelector = '[data-editor-listitem-checkbox]';

function checkboxOf(item: HTMLElement): HTMLElement | null {
  return item.querySelector<HTMLElement>(`:scope > ${boxSelector}`);
}

function toggle(editor: LexicalEditor, item: HTMLElement): void {
  if (!editor.isEditable()) return;
  editor.update(() => {
    const node = $getNearestNodeFromDOMNode(item);
    if ($isListItemNode(node))
      $setTaskListItemChecked(node, !$getTaskListItemChecked(node));
  });
}

function selectionIsOutside(editor: LexicalEditor, item: HTMLElement): boolean {
  return editor.read(() => {
    const node = $getNearestNodeFromDOMNode(item);
    if (!$isListItemNode(node)) return false;
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return false;
    return [selection.anchor, selection.focus].some((point) => {
      const at = point.getNode();
      return !at.is(node) && !node.isParentOf(at);
    });
  });
}

function focusCheckbox(item: HTMLElement): void {
  checkboxOf(item)?.focus({ preventScroll: true });
}

/**
 * Lexical hands the keyboard to the list item, while the checkbox element
 * holds the role and state. Focus follows it there, and keys keep working:
 * Space toggles, Up and Down move between items, Escape returns to the text.
 */
export function registerChecklistAccessibility(
  editor: LexicalEditor
): () => void {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches(itemSelector))
        return;
      focusCheckbox(target);
    };
    const onClick = (event: MouseEvent) => {
      if (event.detail !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const box = target.closest(boxSelector);
      if (!box || !root.contains(box)) return;
      const item = box.closest<HTMLElement>(itemSelector);
      if (!item || !editor.isEditable()) return;
      event.preventDefault();
      toggle(editor, item);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (isComposingKey(event)) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const box = target.closest(boxSelector);
      if (!box || !root.contains(box)) return;
      const item = box.closest<HTMLElement>(itemSelector);
      if (!item) return;
      const { key } = event;
      const stop = () => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      if (key === ' ') {
        if (!editor.isEditable()) return;
        if (selectionIsOutside(editor, item)) {
          root.focus({ preventScroll: true });
          stop();
          return;
        }
        stop();
        toggle(editor, item);
        return;
      }
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        stop();
        const items = Array.from(
          root.querySelectorAll<HTMLElement>(itemSelector)
        );
        const next =
          items[items.indexOf(item) + (key === 'ArrowDown' ? 1 : -1)];
        if (!next) return;
        editor.update(
          () => {
            const node = $getNearestNodeFromDOMNode(next);
            if ($isListItemNode(node)) node.selectStart();
          },
          { onUpdate: () => focusCheckbox(next) }
        );
        return;
      }
      if (key === 'Escape') {
        stop();
        root.focus({ preventScroll: true });
        return;
      }
      if (key === 'ArrowLeft') {
        root.focus({ preventScroll: true });
        return;
      }
      if (['Alt', 'CapsLock', 'Control', 'Meta', 'Shift'].includes(key)) return;
      root.focus({ preventScroll: true });
    };
    const doc = root.ownerDocument;
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('click', onClick);
    // Lexical handles keys on the root before events bubble back out of it.
    doc.addEventListener('keydown', onKeyDown, true);
    return () => {
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('click', onClick);
      doc.removeEventListener('keydown', onKeyDown, true);
    };
  });
}
