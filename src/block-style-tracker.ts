import {
  $getNearestNodeFromDOMNode,
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  type NodeKey,
} from 'lexical';
import { isComposingKey } from './ime.ts';
import type { StyledBlock } from './block-style-model.ts';
import { $styledBlockOf } from './block-style-node.ts';
import { offeredStyles } from './block-style-registry.ts';
import {
  $closestStyledBlock,
  $selectedStyledBlock,
} from './styled-block-around.ts';

export interface StyleTarget {
  key: NodeKey;
  block: StyledBlock;
}

export interface TrackerState {
  /** Block the style button belongs to: under the pointer, else at the caret. */
  active: StyleTarget | null;
  /** Block whose panel is open. */
  open: StyleTarget | null;
}

const same = (left: StyleTarget | null, right: StyleTarget | null) =>
  left?.key === right?.key && left?.block === right?.block;

/** Height of the style button and the gap below it. */
const buttonRoom = 26;

const opensStyles = ({ key, altKey }: KeyboardEvent) => key === 'F10' && altKey;

/** Follows the pointer and the caret, and keeps the button on its block. */
export class BlockStyleTracker {
  private state: TrackerState = { active: null, open: null };
  private readonly listeners = new Set<() => void>();
  private container: HTMLElement | null = null;
  private hovered: NodeKey | null = null;

  constructor(readonly editor: LexicalEditor) {}

  getSnapshot = () => this.state;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private set(next: TrackerState) {
    if (
      same(next.active, this.state.active) &&
      same(next.open, this.state.open)
    )
      return;
    this.state = next;
    for (const listener of [...this.listeners]) listener();
  }

  private $target(node: LexicalNode | null): StyleTarget | null {
    const block = node && $styledBlockOf(node);
    if (!node || !block || !offeredStyles(this.editor)[block]) return null;
    return { key: node.getKey(), block };
  }

  /** Opens the panel of a block, or of the block around the caret. */
  open = (key?: NodeKey): boolean => {
    if (!this.editor.isEditable()) return false;
    const target = this.editor.read(() => {
      const from = key
        ? this.editor.getEditorState()._nodeMap.get(key)
        : $selectedStyledBlock();
      return this.$target(from ? $closestStyledBlock(from) : null);
    });
    if (!target) return false;
    this.set({ active: target, open: target });
    this.place();
    return true;
  };

  close = () => {
    this.set({ ...this.state, open: null });
    this.refresh();
  };

  private refresh = () => {
    const { open } = this.state;
    const editable = this.editor.isEditable();
    // Also runs as a listener, where another update may be waiting. It brings its own.
    const state = this.editor.getEditorState();
    state.read(
      () => {
        const nodes = state._nodeMap;
        const find = (key: NodeKey | null | undefined) =>
          this.$target((key && nodes.get(key)) || null);
        const opened = editable ? find(open?.key) : null;
        const active = editable
          ? (opened ??
            find(this.hovered) ??
            this.$target($selectedStyledBlock()))
          : null;
        this.set({ active, open: opened });
      },
      { editor: this.editor }
    );
    this.place();
  };

  /** Writes the corner of the block as variables, so scrolling needs no React. */
  private place = () => {
    const { container, state } = this;
    const element =
      state.active && this.editor.getElementByKey(state.active.key);
    if (!container || !element) return;
    const box = element.getBoundingClientRect();
    const base = container.getBoundingClientRect();
    const rtl = getComputedStyle(container).direction === 'rtl';
    const { style } = container;
    // The button sits above the block. Keep it inside for the first block.
    const top = box.top - base.top;
    const isInView = box.bottom - base.top > buttonRoom;
    style.setProperty(
      '--block-top',
      `${isInView ? Math.max(top, buttonRoom) : top}px`
    );
    style.setProperty(
      '--block-end',
      `${rtl ? box.left - base.left : base.right - box.right}px`
    );
  };

  private keyAt(target: EventTarget | null): NodeKey | null {
    const root = this.editor.getRootElement();
    if (!(target instanceof Node) || !root?.contains(target)) return null;
    return this.editor.read(() => {
      const node = $getNearestNodeFromDOMNode(target);
      return (node && $closestStyledBlock(node)?.getKey()) ?? null;
    });
  }

  /** From a title or a tab name. The text has the editor command below. */
  private onFieldKey = (event: KeyboardEvent) => {
    const { target } = event;
    if (
      !opensStyles(event) ||
      isComposingKey(event) ||
      target === this.editor.getRootElement()
    )
      return;
    const key = this.keyAt(target);
    if (key && this.open(key)) event.preventDefault();
  };

  private onPointer = ({ target }: PointerEvent) => {
    const root = this.editor.getRootElement();
    if (!(target instanceof Node) || !root || this.state.open) return;
    if (!root.contains(target)) return;
    const key = this.keyAt(target);
    if (key === this.hovered) return;
    this.hovered = key;
    this.refresh();
  };

  /** Attaches to the positioned element around the text. */
  attach = (container: HTMLElement | null) => {
    if (!container) return;
    this.container = container;
    const events = new AbortController();
    const { signal } = events;
    container.addEventListener('pointermove', this.onPointer, { signal });
    container.addEventListener('pointerdown', this.onPointer, { signal });
    container.addEventListener('keydown', this.onFieldKey, { signal });
    container.addEventListener(
      'pointerleave',
      () => {
        this.hovered = null;
        this.refresh();
      },
      { signal }
    );
    const sizes = new ResizeObserver(this.place);
    sizes.observe(container);
    const unregister = mergeRegister(
      this.editor.registerUpdateListener(this.refresh),
      this.editor.registerEditableListener(this.refresh),
      this.editor.registerCommand(
        KEY_DOWN_COMMAND,
        (event) => {
          if (!opensStyles(event) || !this.open()) return false;
          event.preventDefault();
          return true;
        },
        COMMAND_PRIORITY_LOW
      )
    );
    return () => {
      events.abort();
      sizes.disconnect();
      unregister();
      this.container = null;
    };
  };
}

const trackers = new WeakMap<LexicalEditor, BlockStyleTracker>();

export function blockStyleTracker(editor: LexicalEditor): BlockStyleTracker {
  const current = trackers.get(editor) ?? new BlockStyleTracker(editor);
  trackers.set(editor, current);
  return current;
}

/**
 * Opens the style panel of a block, or of the block around the caret. Returns
 * false when that block has no styles to choose from.
 */
export function openBlockStyles(editor: LexicalEditor, key?: NodeKey): boolean {
  return blockStyleTracker(editor).open(key);
}
