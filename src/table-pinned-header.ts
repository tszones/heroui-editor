import { TableNode } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor, NodeKey } from 'lexical';

import { scrollerOf } from './outline-position.ts';
import { PinnedBars } from './pinned-bars.ts';
import { $selectionMoved, revealCaret } from './table-caret.ts';
import { type TableElements, tableElements } from './table-elements.ts';
import {
  type HeaderCopy,
  readHeader,
  sameHeader,
} from './table-header-copy.ts';
import { scrollTableAlong } from './table-touch.ts';
import { readVisibleArea } from './window-area.ts';

/** Largest part of the visible text a header may cover. */
const most = 0.4;

interface Place {
  elements: TableElements;
  /** Where the header stays, and how much of it the end of the table leaves. */
  top: number;
  height: number;
}

/**
 * Keeps the header of a long table in view while its rows scroll past. A table
 * scrolls sideways in a box of its own, and `position: sticky` would stay in
 * that box, so a copy of the header is shown above the table instead.
 */
export class PinnedTableHeader {
  private readonly tables = new Set<NodeKey>();
  private container: HTMLElement | null = null;
  private host: HTMLElement | null = null;
  private copy: HeaderCopy | null = null;
  private frame = 0;
  private hasMoved = false;
  private readonly bars = new PinnedBars(() => this.refresh());
  /** Exists once there is a page, because the class is made on servers too. */
  private sizes: ResizeObserver | null = null;

  constructor(private readonly editor: LexicalEditor) {}

  start(container: HTMLElement, host: HTMLElement): () => void {
    const { editor, refresh } = this;
    this.container = container;
    this.host = host;
    const events = new AbortController();
    const { signal } = events;
    // The page, the document or a table may be what scrolls. The toolbar takes
    // its place in the frame after this event, and finds the header there.
    window.addEventListener('scroll', this.onScroll, { capture: true, signal });
    window.visualViewport?.addEventListener('scroll', this.onScroll, {
      signal,
    });
    window.addEventListener('resize', refresh, { signal });
    host.addEventListener('wheel', this.onWheel, { passive: false, signal });
    this.sizes = new ResizeObserver(refresh);
    this.sizes.observe(container);
    const stop = mergeRegister(
      editor.registerMutationListener(
        TableNode,
        (changes) => {
          for (const [key, change] of changes)
            if (change === 'destroyed') this.tables.delete(key);
            else this.tables.add(key);
          refresh();
        },
        { skipInitialization: false }
      ),
      editor.registerUpdateListener(({ editorState, prevEditorState }) => {
        if ($selectionMoved(prevEditorState, editorState)) this.hasMoved = true;
        if (this.tables.size > 0) refresh();
      }),
      () => events.abort()
    );
    return () => {
      stop();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.clear();
      this.bars.stop();
      this.sizes?.disconnect();
      this.sizes = null;
      this.tables.clear();
      this.container = null;
      this.host = null;
    };
  }

  /** The cell a part of the copy stands for. */
  cellAt(target: Element): NodeKey | null {
    const { copy } = this;
    const cell = target.closest<HTMLElement>('td, th');
    return (cell && copy?.keys.get(cell)) ?? null;
  }

  readonly refresh = () => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  };

  private readonly onScroll = () => {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.draw();
  };

  private draw() {
    const root = this.editor.getRootElement();
    if (!root || !this.host) return;
    const place = this.find(root);
    if (place) this.show(place);
    else this.clear();
    if (!this.hasMoved) return;
    this.hasMoved = false;
    revealCaret(this.editor, place);
  }

  /** The table whose header has left the visible text while its rows have not. */
  private find(root: HTMLElement): Place | null {
    let area: ReturnType<typeof readVisibleArea> | null = null;
    for (const key of this.tables) {
      const elements = tableElements(this.editor, key);
      if (!elements) continue;
      const box = elements.table.getBoundingClientRect();
      if (box.top > window.innerHeight || box.bottom < 0) continue;
      area ??= readVisibleArea(root, null, false, this.bars.read(root));
      const start = Math.max(
        area.top,
        // Some styles give a long table a height, and scroll inside it.
        elements.wrapper.getBoundingClientRect().top
      );
      if (box.top >= start || box.bottom <= start) continue;
      const header = readHeader(this.editor, elements);
      if (!header || header.top >= start - 0.5) continue;
      if (header.height > (area.bottom - start) * most) continue;
      const height = Math.min(header.height, box.bottom - start);
      return { elements, top: start, height };
    }
    return null;
  }

  private show({ elements, top, height }: Place) {
    const { host, editor } = this;
    if (!host || !this.container) return;
    const copy = sameHeader(editor, this.container, elements, this.copy);
    if (!copy) {
      this.clear();
      return;
    }
    let isNew = false;
    if (copy !== this.copy) {
      this.clear();
      this.copy = copy;
      host.replaceChildren(copy.box);
      isNew = true;
      // A column that is dragged wider takes its header along.
      for (const cell of copy.sources) this.sizes?.observe(cell);
    }
    const { left, width } = elements.wrapper.getBoundingClientRect();
    host.hidden = false;
    host.style.width = `${width}px`;
    host.style.height = `${height}px`;
    this.moveTo(host, left, top);
    if (isNew) this.alignRow(host, copy);
    copy.box.scrollLeft = elements.wrapper.scrollLeft;
  }

  /** A style can leave room below the row, for example between cards. */
  private alignRow(host: HTMLElement, { box, keys }: HeaderCopy) {
    const row = Math.max(
      ...Array.from(keys.keys(), (cell) => cell.getBoundingClientRect().bottom)
    );
    box.style.bottom = `${row - host.getBoundingClientRect().bottom}px`;
  }

  /** A host page may move or animate a box around the editor. */
  private moveTo(host: HTMLElement, left: number, top: number) {
    const now = host.getBoundingClientRect();
    if (Math.abs(now.left - left) < 0.5 && Math.abs(now.top - top) < 0.5)
      return;
    const x = Number.parseFloat(host.style.left) || 0;
    const y = Number.parseFloat(host.style.top) || 0;
    host.style.left = `${x + left - now.left}px`;
    host.style.top = `${y + top - now.top}px`;
  }

  private clear() {
    if (!this.copy) return;
    for (const cell of this.copy.sources) this.sizes?.unobserve(cell);
    this.copy = null;
    if (!this.host) return;
    this.host.hidden = true;
    this.host.replaceChildren();
  }

  /** The copy lies outside of what scrolls, so the wheel is passed on. */
  private readonly onWheel = (event: WheelEvent) => {
    const root = this.editor.getRootElement();
    const { copy } = this;
    if (!root || !copy || event.ctrlKey) return;
    scrollTableAlong(copy.wrapper, event);
    const scroller = scrollerOf(root);
    if (event.shiftKey || scroller === document.scrollingElement) return;
    event.preventDefault();
    scroller.scrollBy(0, event.deltaY);
  };
}
