import {
  $getTaskListItemChecked,
  $isListItemNode,
  $isListNode,
  $setTaskListItemChecked,
} from '@lexical/list';
import { calculateZoomLevel } from '@lexical/utils';
import {
  $getNearestNodeFromDOMNode,
  getNearestEditorFromDOMNode,
  type LexicalEditor,
  mergeRegister,
  registerEventListeners,
} from 'lexical';

interface Press {
  item: HTMLElement;
  down: PointerEvent;
  contact?: { id: number; start: TouchEvent; end?: TouchEvent };
  up?: PointerEvent;
}

interface MarkerClick {
  item: HTMLElement;
  id: number;
  kind: 'mouse' | 'pen';
  up?: PointerEvent;
}

// Older engines may send a MouseEvent with only the input device capability.
export function fromTouch(event: MouseEvent): boolean {
  const click = event as MouseEvent & {
    pointerType?: string;
    sourceCapabilities?: { firesTouchEvents: boolean } | null;
  };
  return (
    click.pointerType === 'touch' || !!click.sourceCapabilities?.firesTouchEvents
  );
}

function moved({ down }: Press, point: Touch | PointerEvent) {
  return (
    Math.abs(point.clientX - down.clientX) > 10 ||
    Math.abs(point.clientY - down.clientY) > 10
  );
}

// The first line's CSS marker can already include the full touch target.
function marker(editor: LexicalEditor, event: MouseEvent, touch = false) {
  const item = event.target;
  if (
    !(item instanceof HTMLElement) ||
    !item.matches('li[data-editor-checklist-item]') ||
    getNearestEditorFromDOMNode(item) !== editor ||
    editor.isComposing() ||
    event.defaultPrevented ||
    event.button !== 0
  )
    return null;
  const view = item.ownerDocument.defaultView;
  if (!view) return null;
  const style = view.getComputedStyle(item, '::before');
  const width = parseFloat(style.width);
  if (!(width > 0)) return null;
  const rect = item.getBoundingClientRect();
  // Older engines report an unscaled rect. With standard CSS zoom the
  // rect is scaled but the pseudo-element's computed dimensions are not.
  const zoom = calculateZoomLevel(item);
  const scale = item.currentCSSZoom || 1;
  const x = event.clientX / zoom;
  const y = (event.clientY / zoom - rect.top) / scale;
  const rtl = view.getComputedStyle(item).direction === 'rtl';
  const offset = (rtl ? rect.right - x : x - rect.left) / scale;
  const start = parseFloat(style.insetInlineStart) || 0;
  const height = parseFloat(style.height) || width;
  const top = parseFloat(style.top) || 0;
  const dx = touch ? Math.max(0, (44 - width) / 2) : 0;
  const dy = touch ? Math.max(0, (44 - height) / 2) : 0;
  if (offset < start - dx || offset >= start + width + dx) return null;
  if (y < top - dy || y >= top + height + dy) return null;
  return item;
}

/** Keep the caret off the marker without cancelling the start of a pan. */
export function bindChecklistMarkers(
  editor: LexicalEditor,
  root: HTMLElement,
  onMarkerPress: (event: Event) => void
) {
  const doc = root.ownerDocument;
  let mouse: MarkerClick | null = null;
  let pending: Press | undefined;
  let unwatch: (() => void) | undefined;
  function clear() {
    pending = undefined;
    unwatch?.();
    unwatch = undefined;
  }
  function watch(press: Press) {
    pending = press;
    // A second finger can land outside the editor and lift before the
    // first. Observe only during this gesture and never cancel a scroll.
    unwatch = registerEventListeners(doc, {
      pointerdown(event) {
        if (event.pointerType === 'touch') clear();
      },
      touchstart(event) {
        if (event.touches.length > 1) clear();
      },
    }, { capture: true, passive: true });
  }
  function reset() {
    clear();
    mouse = null;
  }
  function activate(item: HTMLElement, event: Event) {
    if (
      event.defaultPrevented ||
      event.target !== item ||
      !root.contains(item) ||
      !item.matches('li[data-editor-checklist-item]') ||
      getNearestEditorFromDOMNode(item) !== editor ||
      !editor.isEditable() ||
      editor.isComposing()
    )
      return;
    if (event.type === 'touchend' && event.cancelable) event.preventDefault();
    editor.update(() => {
      const node = $getNearestNodeFromDOMNode(item);
      if (!$isListItemNode(node)) return;
      const checked = $getTaskListItemChecked(node);
      if (checked === undefined) return;
      item.focus({ preventScroll: true });
      const list = node.getParent();
      if ($isListNode(list) && list.getListType() === 'check')
        node.toggleChecked();
      else $setTaskListItemChecked(node, !checked);
    });
    onMarkerPress(event);
  }
  function finish(press: Press, event: Event) {
    // A pointer-only device has no touchend. Otherwise wait for both
    // releases. Only a completed tap can suppress a compatibility click.
    const { contact, up } = press;
    if (!up || (contact && !contact.end)) return;
    clear();
    if (
      up.defaultPrevented ||
      contact?.start.defaultPrevented ||
      contact?.end?.defaultPrevented
    )
      return;
    activate(press.item, event);
  }
  return mergeRegister(
    reset,
    editor.registerEditableListener(reset),
    registerEventListeners(
      root,
      {
        pointerdown(event) {
          mouse = null;
          const { pointerId: id, pointerType: kind } = event;
          const touch = kind === 'touch';
          if (touch) clear();
          if (!event.isPrimary || !event.cancelable) return;
          if (!touch && kind !== 'mouse' && kind !== 'pen') return;
          const item = marker(editor, event, touch);
          if (!item) return;
          // A read-only marker should leave the scroll area focused.
          if (!editor.isEditable()) {
            if (!touch) event.preventDefault();
            return;
          }
          event.preventDefault();
          // A composed event's target can become the shadow host on return.
          if (kind === 'mouse' || kind === 'pen') mouse = { item, id, kind };
          else watch({ item, down: event });
        },
        mousedown(event) {
          if (marker(editor, event)) event.preventDefault();
        },
      },
      { capture: true }
    ),
    registerEventListeners(
      root,
      {
        contextmenu: clear,
        pointermove(event) {
          const press = pending;
          if (press?.down.pointerId === event.pointerId && moved(press, event))
            clear();
        },
        pointercancel(event) {
          if (pending?.down.pointerId === event.pointerId) clear();
          if (mouse?.id === event.pointerId) mouse = null;
        },
        pointerout(event) {
          if (
            mouse?.id === event.pointerId &&
            !mouse.up &&
            event.target === mouse.item
          )
            mouse = null;
        },
        lostpointercapture(event) {
          if (mouse?.id === event.pointerId && !mouse.up) mouse = null;
          const press = pending;
          if (press?.down.pointerId === event.pointerId && !press.up) clear();
        },
        touchstart(event) {
          mouse = null;
          if (event.touches.length !== 1) return clear();
          const press = pending;
          if (!press) return;
          if (
            event.target !== press.item ||
            event.defaultPrevented ||
            event.changedTouches.length !== 1 ||
            event.changedTouches[0].identifier !== event.touches[0].identifier ||
            moved(press, event.touches[0]) ||
            press.contact
          )
            return clear();
          press.contact = { id: event.touches[0].identifier, start: event };
        },
        touchmove(event) {
          const press = pending;
          if (!press?.contact) return;
          const point = event.touches[0];
          if (
            event.touches.length !== 1 ||
            point.identifier !== press.contact.id ||
            moved(press, point)
          )
            clear();
        },
        touchcancel: clear,
      },
      { capture: true, passive: true }
    ),
    registerEventListeners(root, {
      pointerup(event) {
        if (mouse && (event.pointerType !== 'touch' || mouse.id === event.pointerId)) {
          if (
            mouse.up ||
            !event.isPrimary ||
            event.pointerId !== mouse.id ||
            event.pointerType !== mouse.kind ||
            marker(editor, event) !== mouse.item
          )
            mouse = null;
          else mouse.up = event;
          return;
        }
        const press = pending;
        if (!press || press.down.pointerId !== event.pointerId) return;
        if (
          event.pointerType !== 'touch' ||
          event.target !== press.item ||
          event.defaultPrevented ||
          moved(press, event)
        )
          return clear();
        press.up = event;
        finish(press, event);
      },
      touchend(event) {
        const press = pending;
        if (!press?.contact) return;
        const point = event.changedTouches[0];
        if (
          event.target !== press.item ||
          event.defaultPrevented ||
          event.touches.length ||
          event.changedTouches.length !== 1 ||
          point.identifier !== press.contact.id ||
          moved(press, point)
        )
          return clear();
        press.contact.end = event;
        finish(press, event);
      },
      click(event) {
        // A late touch click can arrive during an unrelated mouse press.
        if (!mouse || fromTouch(event) || event.detail === 0) return;
        if (!mouse.up && event.pointerId == null) return;
        const { item, id, kind, up } = mouse;
        mouse = null;
        // Require a local release even for legacy, unnumbered MouseEvents.
        // A later listener can still have vetoed that release while bubbling.
        if (
          !up ||
          up.defaultPrevented ||
          (event.pointerId != null && event.pointerId !== id) ||
          (event.pointerType && event.pointerType !== kind) ||
          marker(editor, event) !== item
        )
          return;
        activate(item, event);
      },
    })
  );
}
