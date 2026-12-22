import { $isTableNode } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $getNearestNodeFromDOMNode,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { hasCells } from './block-focus.ts';
import { isTouchScreen } from './platform.ts';
import { tableElements } from './table-elements.ts';
import {
  $findSpot,
  type Pointed,
  sameSpot,
  type TablePin,
  type TableSpot,
} from './table-spot.ts';
import { scrollTableAlong, stopTableSwipe } from './table-touch.ts';

/** Ms the tools stay after the pointer left the table. */
const LINGER = 160;

/**
 * Follows the pointer and the caret, and knows which row and column the tools
 * of a table belong to. Reads the page at most once per frame.
 */
export class TableTracker {
  private spot: TableSpot | null = null;
  private pointed: Pointed | null = null;
  private container: HTMLElement | null = null;
  private readonly watchers = new Set<() => void>();
  private frame = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private holds = 0;
  private pin: TablePin | null = null;
  private dragging: TableSpot['dragging'] = null;

  constructor(private readonly editor: LexicalEditor) {}

  readonly subscribe = (notify: () => void) => {
    this.watchers.add(notify);
    return () => this.watchers.delete(notify);
  };
  readonly read = () => this.spot;

  /** Ref of the layer with the tools, which would keep the wheel to itself. */
  readonly layer = (element: HTMLElement | null) => {
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      const { editor, spot } = this;
      const elements = spot && tableElements(editor, spot.table);
      if (elements) scrollTableAlong(elements.wrapper, event);
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  };

  /** Keeps the tools in place while a menu is open or something is dragged. */
  hold(
    pin: TablePin
  ): (pointer?: { clientX: number; clientY: number }) => void {
    this.pin = pin;
    this.holds++;
    let isHeld = true;
    return (pointer) => {
      if (!isHeld) return;
      isHeld = false;
      this.holds--;
      if (this.holds === 0) this.pin = null;
      // The coordinates of an event are no properties that spread.
      const { clientX, clientY } = pointer ?? {};
      this.pointed =
        clientX === undefined || clientY === undefined
          ? null
          : { table: pin.table, clientX, clientY };
      this.refresh();
    };
  }

  setDragging(dragging: TableSpot['dragging']) {
    this.dragging = dragging;
    this.refresh();
  }

  start(container: HTMLElement): () => void {
    this.container = container;
    const { editor, refresh } = this;
    const events = new AbortController();
    const { signal } = events;
    container.addEventListener('pointermove', this.onMove, { signal });
    container.addEventListener('pointerleave', this.onLeave, { signal });
    container.addEventListener('focusin', refresh, { signal });
    container.addEventListener('focusout', refresh, { signal });
    container.addEventListener('scroll', refresh, { capture: true, signal });
    const resize = new ResizeObserver(refresh);
    resize.observe(container);
    const stop = mergeRegister(
      editor.registerUpdateListener(refresh),
      editor.registerEditableListener(refresh),
      editor.registerRootListener((root, previous) => {
        if (previous) resize.unobserve(previous);
        if (root) resize.observe(root);
      }),
      () => resize.disconnect(),
      () => events.abort()
    );
    return () => {
      stop();
      clearTimeout(this.timer);
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.pointed = null;
      this.show(null);
      this.container = null;
    };
  }

  readonly refresh = () => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.show(this.find());
    });
  };

  private show(next: TableSpot | null) {
    if (sameSpot(this.spot, next)) return;
    this.spot = next;
    for (const notify of this.watchers) notify();
  }

  private find(): TableSpot | null {
    const { editor, container } = this;
    if (!container || !editor.isEditable()) return null;
    const hasFocus = this.hasFocus();
    return editor.getEditorState().read(
      () =>
        $findSpot({
          editor,
          container,
          hasFocus,
          pin: this.pin,
          pointed: this.pointed,
          before: this.spot,
          dragging: this.dragging,
        }),
      { editor }
    );
  }

  private hasFocus(): boolean {
    const page = this.container?.ownerDocument;
    if (this.holds > 0) return true;
    if (!page?.activeElement) return false;
    // Cells that were selected with a finger do not take the focus.
    if (isTouchScreen() && hasCells(this.editor)) return true;
    return Boolean(this.container?.contains(page.activeElement));
  }

  private readonly onMove = (event: PointerEvent) => {
    // A finger has no resting place. The tools follow its caret instead.
    if (stopTableSwipe(event) || this.holds > 0) return;
    const { target, clientX, clientY } = event;
    if (!(target instanceof Element)) return;
    // A tool lies on the edge of two rows or columns, and stays where it is.
    if (target.closest('[data-table-tools]')) {
      this.stay();
      return;
    }
    const table = this.tableAt(target);
    if (!table) {
      this.leave();
      return;
    }
    this.stay();
    this.pointed = { table, clientX, clientY };
    this.refresh();
  };

  private tableAt(target: Element): NodeKey | null {
    const element = target.closest('table');
    if (!element || !this.editor.getRootElement()?.contains(element))
      return null;
    return this.editor.getEditorState().read(
      () => {
        const node = $getNearestNodeFromDOMNode(element);
        return $isTableNode(node) ? node.getKey() : null;
      },
      { editor: this.editor }
    );
  }

  private stay() {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private leave() {
    if (!this.pointed || this.timer !== undefined) return;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      if (this.holds > 0) return;
      this.pointed = null;
      this.refresh();
    }, LINGER);
  }

  private readonly onLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' && this.holds === 0) this.leave();
  };
}
