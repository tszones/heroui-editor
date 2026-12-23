import { DOMRenderExtension, domOverride } from '@lexical/html';
import {
  $getTaskListItemChecked,
  $isListNode,
  ListItemNode,
} from '@lexical/list';
import { configExtension, defineExtension } from 'lexical';

/** The item itself stays a plain list item, focusable for Lexical's keys. */
const itemMark = 'data-editor-checklist-item';
/** The content wrapper carries the checkbox role and its state. */
const boxMark = 'data-editor-listitem-checkbox';

function $isCheckItem(node: ListItemNode): boolean {
  return (
    $getTaskListItemChecked(node) !== undefined &&
    !$isListNode(node.getFirstChild())
  );
}

function contentBox(item: HTMLElement): HTMLElement | null {
  return item.querySelector<HTMLElement>(`:scope > [${boxMark}]`);
}

function syncCheckItem(item: HTMLElement, node: ListItemNode): void {
  const box = contentBox(item);
  if (!box) return;
  const checked = $getTaskListItemChecked(node) === true;
  box.setAttribute('role', 'checkbox');
  box.setAttribute('aria-checked', checked ? 'true' : 'false');
  box.setAttribute('tabindex', '-1');
  item.setAttribute(itemMark, '');
  item.setAttribute('data-editor-listitem-checked', String(checked));
  // The list item keeps its implicit `listitem` role and the focus that
  // Lexical moves to it, so keyboard and click handling stay in one place.
  item.removeAttribute('role');
  item.removeAttribute('aria-checked');
  item.setAttribute('tabindex', '-1');
}

function createBox(item: HTMLElement): HTMLElement {
  const box = item.ownerDocument.createElement('span');
  box.setAttribute(boxMark, '');
  item.insertBefore(box, item.firstChild);
  return box;
}

/**
 * Lexical gives check-list items `role="checkbox"` on the `<li>` itself, which
 * HTML-ARIA does not allow there. The item keeps Lexical's focus and keys and
 * the content moves into a checkbox element inside it, so assistive technology
 * gets a proper checkbox with the item's text as its name.
 */
export const accessibleListDomExtension = defineExtension({
  name: '@heroui-editor/accessible-list-dom',
  dependencies: [
    configExtension(DOMRenderExtension, {
      overrides: [
        domOverride([ListItemNode], {
          $createDOM(node, $next) {
            const item = $next();
            if (!$isCheckItem(node)) return item;
            createBox(item);
            syncCheckItem(item, node);
            return item;
          },
          $updateDOM(node, _previous, item, $next) {
            if ($next()) return true;
            const checkItem = $isCheckItem(node);
            const box = contentBox(item);
            if (checkItem !== (box !== null)) return true;
            if (checkItem) syncCheckItem(item, node);
            return false;
          },
          $getDOMSlot(node, item, $next) {
            const slot = $next();
            const box = contentBox(item);
            return $isCheckItem(node) && box ? slot.withElement(box) : slot;
          },
        }),
      ],
    }),
  ],
});
