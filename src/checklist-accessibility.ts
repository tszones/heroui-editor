import {
  $getTaskListItemChecked,
  $isListItemNode,
  $setTaskListItemChecked,
} from '@lexical/list';
import {
  $findMatchingParent,
  $getDOMTextNode,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getPreviousSelection,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_BEFORE_LOW,
  COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_LOW,
  getDOMSelectionPoints,
  getNearestEditorFromDOMNode,
  KEY_ARROW_LEFT_COMMAND,
  KEY_ARROW_RIGHT_COMMAND,
  type LexicalEditor,
  mergeRegister,
  registerEventListener,
  registerEventListeners,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

import { bindChecklistMarkers, fromTouch } from './checklist-touch.ts';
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

function hasTextSelection(editor: LexicalEditor, root: HTMLElement): boolean {
  // A drag may precede selectionchange. Check both views of the range.
  // A collapsed caret can stay on the previous row when box focus moves.
  const dom = root.ownerDocument.getSelection();
  if (dom?.rangeCount && !dom.isCollapsed) {
    const { anchorNode, focusNode } = getDOMSelectionPoints(dom, root);
    if (
      getNearestEditorFromDOMNode(anchorNode) === editor ||
      getNearestEditorFromDOMNode(focusNode) === editor
    )
      return true;
  }
  return editor.read(() => {
    const selection = $getSelection();
    return $isRangeSelection(selection) && !selection.isCollapsed();
  });
}

function focusCheckbox(item: HTMLElement): void {
  checkboxOf(item)?.focus({ preventScroll: true });
}

// A click at the existing caret may leave the label's checkbox focused.
// Wait for the completed click so native caret placement and drags run first.
function $focusClickedText(editor: LexicalEditor, event: MouseEvent): void {
  if (!event.isTrusted || event.defaultPrevented || event.button !== 0) return;
  if (event.detail !== 1) return;
  if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
  const hit = event.target;
  if (!(hit instanceof Element)) return;
  const target = hit.closest<HTMLElement>('[data-lexical-text]');
  const box = target?.parentElement;
  if (!target || !box?.matches(`${itemSelector} > ${boxSelector}:focus`)) return;
  if (hit.closest('a,button,input,select,textarea,summary,[role],[tabindex],[contenteditable]') !== box)
    return;
  if (getNearestEditorFromDOMNode(target) !== editor) return;
  if (!editor.isEditable() || editor.isComposing()) return;

  const root = editor.getRootElement();
  const dom = root?.ownerDocument.getSelection();
  if (!root || !dom?.isCollapsed || dom.rangeCount !== 1) return;
  const { anchorNode, anchorOffset } = getDOMSelectionPoints(dom, root);
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return;
  const { anchor } = selection;
  if (anchor.type !== 'text' || anchor.offset !== anchorOffset) return;
  if (editor.getElementByKey(anchor.key) !== target) return;
  const text = $getDOMTextNode(anchor.getNode(), target);
  if (!text || text !== anchorNode) return;

  root.focus({ preventScroll: true });
  // Some DOMs reset the caret to the host itself on focus. Only repair that
  // reset, never a new selection or a focus change made by another handler.
  if (
    root.matches(':focus') &&
    dom.isCollapsed &&
    dom.anchorNode === root &&
    dom.anchorOffset === 0 &&
    root.contains(text) &&
    anchorOffset <= text.length
  )
    dom.collapse(text, anchorOffset);
}

// The list command reads the last commit. The keydown can already see a
// different caret or range, in either direction, before selectionchange.
function $checklistArrow(
  editor: LexicalEditor,
  event: KeyboardEvent,
  phase: 'guard' | 'shortcut'
): boolean {
  const root = editor.getRootElement();
  const right = event.key === 'ArrowRight';
  if (
    !root ||
    (!right && event.key !== 'ArrowLeft') ||
    !(event.target instanceof Element) ||
    getNearestEditorFromDOMNode(event.target) !== editor
  )
    return false;

  const previous = $getPreviousSelection();
  if (!$isRangeSelection(previous) || !previous.isCollapsed()) return false;
  const { anchor } = previous;
  const current = $getSelection();
  const point = $isRangeSelection(current) && current.isCollapsed()
    ? current.anchor : null;
  if (anchor.type === 'text' && anchor.offset && point?.offset !== 0) return false;
  const node = $getNodeByKey(anchor.key);
  if (!node) return false;
  const block = $findMatchingParent(
    node,
    (parent) => $isElementNode(parent) && !parent.isInline()
  );
  if (!$isListItemNode(block)) return false;
  // Home can move from a later formatted run to the first run of this
  // item before selectionchange. It must not enter a different row.
  const first = block.getFirstDescendant();
  const wouldEnter = anchor.type === 'element' || (anchor.offset === 0 && first === node);
  const atStart = point?.offset === 0 &&
    (point.type === 'element' ? point.key === block.getKey() : point.key === first?.getKey());
  if (!wouldEnter && (!atStart || phase === 'shortcut')) return false;
  const item = editor.getElementByKey(block.getKey());
  if (!item?.matches(itemSelector)) return false;

  // Suppress a stale upstream Left shortcut without preventing native
  // selection movement. Right normally belongs to the text in LTR lists.
  const guard = !right;
  if (!atStart || event.target !== root || !root.matches(':focus')) return guard;
  if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey)
    return guard;
  if (event.defaultPrevented || isComposingKey(event) || editor.isComposing())
    return guard;
  if (!editor.isEditable() || right !== (getComputedStyle(item).direction === 'rtl'))
    return guard;

  const dom = root.ownerDocument.getSelection();
  if (!dom?.isCollapsed || dom.rangeCount !== 1) return guard;
  const { anchorNode, anchorOffset } = getDOMSelectionPoints(dom, root);
  if (anchorOffset !== 0) return guard;
  if (point.type === 'element') {
    if (!item.contains(anchorNode)) return guard;
  } else {
    const span = editor.getElementByKey(point.key);
    if (!span || anchorNode !== $getDOMTextNode(point.getNode(), span))
      return guard;
  }

  // At a committed start let earlier LOW host commands run first.
  if (wouldEnter && phase === 'guard') return false;
  item.focus({ preventScroll: true });
  event.preventDefault();
  return true;
}

/**
 * The list item hands focus to the element with the checkbox role and state.
 * Space toggles, Up and Down move between items, Escape returns to the text.
 */
export function registerChecklistAccessibility(
  editor: LexicalEditor,
  ownMarkers: boolean
): () => void {
  const unregisterRoot = editor.registerRootListener((root) => {
    if (!root) return;
    function editableItem({ target }: Event) {
      return target instanceof HTMLElement && target.matches(itemSelector) &&
        getNearestEditorFromDOMNode(target) === editor &&
        editor.isEditable() && !editor.isComposing() ? target : null;
    }
    function onFocusIn(event: FocusEvent) {
      const item = editableItem(event);
      if (item) focusCheckbox(item);
    }
    // Only a completed marker press should align the caret with the box.
    // The browser may also focus the item briefly while placing a text caret.
    const onMarkerPress = (event: Event) => {
      const item = editableItem(event);
      if (!item || !checkboxOf(item)?.matches(':focus')) return;
      // With no caret Chromium can create one on the next pointer move or
      // keystroke, moving focus to the editing host before keydown.
      const selection = root.ownerDocument.getSelection();
      if (!selection) return;
      // Only a completed press replaces an old selection. Focus can
      // collapse the DOM range before Lexical has dropped its copy.
      if (
        selection.isCollapsed &&
        item.contains(selection.anchorNode) &&
        editor.getEditorState().read(() => $getSelection()?.isCollapsed() !== false)
      )
        return;
      editor.update(
        () => {
          const node = $getNearestNodeFromDOMNode(item);
          if ($isListItemNode(node)) node.selectStart();
        },
        {
          tag: SKIP_SCROLL_INTO_VIEW_TAG,
          onUpdate: () => {
            if (root.matches(':focus')) focusCheckbox(item);
          },
        }
      );
    };
    // The host owns hit testing, swipes and compatibility click suppression.
    // A focused box alone does not prove that this event toggled it. Compare
    // pending values across the event without forcing a commit or taking focus.
    const beforePress = new WeakMap<Event, boolean>();
    function hostChecked(event: Event) {
      const item = editableItem(event);
      if (!item) return;
      return editor.read('pending', () => {
        const node = $getNearestNodeFromDOMNode(item);
        if ($isListItemNode(node)) return $getTaskListItemChecked(node);
      });
    }
    function recordPress(event: Event) {
      const checked = hostChecked(event);
      if (checked !== undefined) beforePress.set(event, checked);
    }
    function afterPress(event: Event) {
      const checked = beforePress.get(event);
      if (checked !== undefined && hostChecked(event) === !checked)
        onMarkerPress(event);
    }
    const onClick = (event: MouseEvent) => {
      if (event.detail !== 0) return;
      const target = event.target;
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        fromTouch(event) ||
        !editor.isEditable() ||
        editor.isComposing() ||
        !(target instanceof Element) ||
        getNearestEditorFromDOMNode(target) !== editor
      )
        return;
      // The role wraps the entire label, which can contain its own actions.
      const box = target.closest(boxSelector);
      if (!box || !root.contains(box)) return;
      if (
        target.closest(
          'a,button,input,select,textarea,summary,[role],[tabindex],[contenteditable]'
        ) !== box
      )
        return;
      const item = box.parentElement;
      if (!item?.matches(itemSelector)) return;
      event.preventDefault();
      toggle(editor, item);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const box = event.target;
      if (
        event.defaultPrevented ||
        !editor.isEditable() ||
        editor.isComposing() ||
        !(box instanceof Element) ||
        !box.matches(`${boxSelector}:focus`) ||
        getNearestEditorFromDOMNode(box) !== editor ||
        isComposingKey(event)
      )
        return;
      const item = box.closest<HTMLElement>(itemSelector);
      if (!item) return;
      const { key } = event;
      const stop = () => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      if (key === ' ') {
        if (hasTextSelection(editor, root)) return;
        // Repeats must not type or scroll, but only the first press toggles.
        stop();
        if (!event.repeat) toggle(editor, item);
        return;
      }
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        stop();
        const items = Array.from(
          root.querySelectorAll<HTMLElement>(itemSelector)
        ).filter((row) => {
          if (getNearestEditorFromDOMNode(row) !== editor) return false;
          if (row === item) return true;
          const box = checkboxOf(row);
          if (!box || row.closest('[hidden],[inert]')) return false;
          if (box.checkVisibility)
            return box.checkVisibility({
              visibilityProperty: true,
              checkVisibilityCSS: true,
            });
          const style = getComputedStyle(box);
          if (
            style.visibility === 'hidden' ||
            style.visibility === 'collapse' ||
            style.display === 'none'
          ) return false;
          for (let el: HTMLElement | null = row; el && el !== root; el = el.parentElement)
            if (getComputedStyle(el).display === 'none') return false;
          return true;
        });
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
      if (['Alt', 'CapsLock', 'Control', 'Meta', 'Shift'].includes(key)) return;
      if (key === 'Escape') stop();
      root.focus({ preventScroll: true });
    };
    return mergeRegister(
      registerEventListeners(root, { focusin: onFocusIn, click: onClick }),
      ownMarkers
        ? bindChecklistMarkers(editor, root, onMarkerPress)
        : mergeRegister(
            registerEventListeners(
              root,
              { click: recordPress, pointerup: recordPress },
              { capture: true }
            ),
            registerEventListeners(root, {
              click: (event) => {
                if (event.detail !== 0) afterPress(event);
              },
              pointerup: (event) => {
                if (event.pointerType === 'touch') afterPress(event);
              },
            })
          ),
      // Handle checkbox keys before Lexical's bubbling editor shortcuts.
      registerEventListener(root, 'keydown', onKeyDown, { capture: true })
    );
  });
  return mergeRegister(
    unregisterRoot,
    editor.registerCommand(
      CLICK_COMMAND,
      (event) => {
        $focusClickedText(editor, event);
        return false;
      },
      COMMAND_PRIORITY_EDITOR
    ),
    editor.registerCommand(
      KEY_ARROW_LEFT_COMMAND,
      (event) => $checklistArrow(editor, event, 'guard'),
      COMMAND_PRIORITY_BEFORE_LOW
    ),
    editor.registerCommand(
      KEY_ARROW_RIGHT_COMMAND,
      (event) => $checklistArrow(editor, event, 'guard'),
      COMMAND_PRIORITY_BEFORE_LOW
    ),
    editor.registerCommand(
      KEY_ARROW_RIGHT_COMMAND,
      (event) => $checklistArrow(editor, event, 'shortcut'),
      COMMAND_PRIORITY_LOW
    ),
    ownMarkers
      ? editor.registerCommand(
          KEY_ARROW_LEFT_COMMAND,
          (event) => $checklistArrow(editor, event, 'shortcut'),
          COMMAND_PRIORITY_LOW
        )
      : () => {}
  );
}
