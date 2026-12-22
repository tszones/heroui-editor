import type { LexicalEditor, NodeKey } from 'lexical';

import {
  focusTableCell,
  syncTableHoverSelection,
  tableCellKeyFor,
  tableHoverEscape,
  tableHoverOverlay,
  updateTableHoverFromEditor,
} from './table-hover-dom.ts';
import {
  measureTableCell,
  sameTableHoverLayout,
  type TableHoverSelection,
} from './table-hover-measure.ts';
import { stopTableSwipe } from './table-touch.ts';

type SetSelection = (next: TableHoverSelection | null) => void;

/** DOM, pointer, focus and Lexical listeners for one mounted table overlay. */
export class TableHoverSession {
  private active: TableHoverSelection | null = null;
  private clearTimer: ReturnType<typeof setTimeout> | undefined;
  private focusTimer: ReturnType<typeof setTimeout> | undefined;
  private suppressFocusSync = false;
  private dismissed = false;

  constructor(
    private readonly editor: LexicalEditor,
    private readonly container: HTMLElement,
    private readonly setSelection: SetSelection,
    /** Escape in a cell selects the whole table. */
    private readonly selectsBlocks = false
  ) {}

  start(): () => void {
    const { container, editor } = this;
    const controller = new AbortController();
    const { signal } = controller;
    container.addEventListener('pointermove', this.onPointerMove, {
      passive: true,
      signal,
    });
    container.addEventListener('pointerdown', this.onPointerDown, { signal });
    container.addEventListener('pointerenter', this.onPointerEnter, { signal });
    container.addEventListener('pointerleave', this.onPointerLeave, { signal });
    container.addEventListener('focusin', this.onFocusIn, { signal });
    container.addEventListener('focusout', this.onFocusOut, { signal });
    window.addEventListener('keydown', this.onKeyDown, {
      capture: true,
      signal,
    });
    window.addEventListener('scroll', this.onScroll, { passive: true, signal });
    window.addEventListener('resize', this.onScroll, { passive: true, signal });
    container.addEventListener('scroll', this.onScroll, {
      capture: true,
      passive: true,
      signal,
    });
    const unregister = editor.registerUpdateListener(() => {
      if (this.dismissed) return;
      updateTableHoverFromEditor(
        editor,
        container,
        this.active,
        (next) => this.apply(next),
        (key) => this.measure(key)
      );
    });
    const resize = new ResizeObserver(() => this.refresh());
    resize.observe(container);
    const root = editor.getRootElement();
    if (root) resize.observe(root);
    return () => {
      controller.abort();
      unregister();
      resize.disconnect();
      this.cancelTimers();
      this.apply(null);
    };
  }

  private apply(next: TableHoverSelection | null) {
    this.active = next;
    this.setSelection(next);
  }

  private cancelTimers() {
    if (this.clearTimer !== undefined) clearTimeout(this.clearTimer);
    if (this.focusTimer !== undefined) clearTimeout(this.focusTimer);
    this.clearTimer = undefined;
    this.focusTimer = undefined;
  }

  private cancelClear() {
    if (this.clearTimer === undefined) return;
    clearTimeout(this.clearTimer);
    this.clearTimer = undefined;
  }

  private scheduleClear() {
    this.cancelClear();
    this.clearTimer = setTimeout(() => {
      this.clearTimer = undefined;
      if (tableHoverOverlay(this.container)?.contains(document.activeElement))
        return;
      this.apply(null);
    }, 160);
  }

  private measure(cellKey: NodeKey) {
    return measureTableCell(this.editor, this.container, cellKey);
  }

  private refresh() {
    if (!this.active) return;
    if (!this.editor.isEditable()) {
      this.apply(null);
      return;
    }
    const next = this.measure(this.active.cellKey);
    if (!next) {
      this.apply(null);
      return;
    }
    if (!sameTableHoverLayout(this.active, next)) this.apply(next);
  }

  private showCell(cell: Element | null) {
    if (!cell || !this.editor.isEditable()) return;
    this.dismissed = false;
    const key = tableCellKeyFor(this.editor, cell);
    if (!key) return;
    if (this.active?.cellKey === key) this.refresh();
    else this.apply(this.measure(key));
  }

  private readonly onScroll = () => this.refresh();

  private readonly onPointerEnter = () => this.cancelClear();

  private readonly onPointerMove = (event: PointerEvent) => {
    if (stopTableSwipe(event)) return;
    if (!this.editor.isEditable()) {
      if (this.active) this.apply(null);
      return;
    }
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-table-hover-actions]')) {
      this.cancelClear();
      return;
    }
    const cell = target.closest('td, th');
    if (!cell) return;
    this.cancelClear();
    this.showCell(cell);
  };

  private readonly onPointerDown = (event: PointerEvent) => {
    this.dismissed = false;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-table-hover-actions]')) {
      this.cancelClear();
      return;
    }
    const cell = target.closest('td, th');
    if (cell) {
      this.cancelClear();
      // A tap shows the controls once the caret is in the cell.
      if (event.pointerType !== 'touch') this.showCell(cell);
      return;
    }
    if (this.active) this.apply(null);
  };

  private readonly onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    this.scheduleClear();
  };

  private readonly onFocusIn = (event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (this.dismissed) return;
    if (tableHoverOverlay(this.container)?.contains(target)) {
      this.cancelClear();
      return;
    }
    if (this.suppressFocusSync) {
      this.suppressFocusSync = false;
      return;
    }
    if (this.editor.getRootElement()?.contains(target))
      syncTableHoverSelection(
        this.editor,
        this.active,
        (next) => this.apply(next),
        (key) => this.measure(key)
      );
  };

  private readonly onFocusOut = () => {
    if (this.focusTimer !== undefined) clearTimeout(this.focusTimer);
    this.focusTimer = setTimeout(() => {
      this.focusTimer = undefined;
      const activeElement = document.activeElement;
      if (!activeElement || !this.container.contains(activeElement))
        this.apply(null);
    }, 0);
  };

  private readonly onKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof Node) || !this.container.contains(target)) return;
    if (event.key !== 'Escape') {
      if (this.dismissed) this.dismissed = false;
      return;
    }
    if (!this.active) return;
    const { inOverlay, inRoot } = tableHoverEscape(
      this.editor,
      this.container,
      event
    );
    if (!inOverlay && !inRoot) return;
    // The same key goes on to select the table as a block.
    if (inOverlay || !this.selectsBlocks) {
      event.preventDefault();
      event.stopPropagation();
    }
    const cellKey = this.active.cellKey;
    this.dismissed = true;
    this.apply(null);
    if (inOverlay) {
      this.suppressFocusSync = true;
      focusTableCell(this.editor, cellKey);
    }
  };
}
