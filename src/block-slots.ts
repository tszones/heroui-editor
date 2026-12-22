import type { LexicalEditor, NodeKey } from 'lexical';

type Slots = ReadonlyMap<NodeKey, HTMLElement>;

/**
 * Elements the renderer makes for React content, such as a table's title.
 * Lexical renders outside React, so React hears about them afterwards.
 */
export class BlockSlots {
  private slots: Slots = new Map();
  private readonly listeners = new Set<() => void>();
  private queued = false;

  getSnapshot = () => this.slots;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  set(key: NodeKey, element: HTMLElement | null) {
    if ((this.slots.get(key) ?? null) === element) return;
    const next = new Map(this.slots);
    if (element) next.set(key, element);
    else next.delete(key);
    this.slots = next;
    this.notify();
  }

  private notify() {
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      for (const listener of [...this.listeners]) listener();
    });
  }
}

/** A table's title, and what a style draws before and after a block. */
export const slotNames = ['caption', 'head', 'foot'] as const;
export type SlotName = (typeof slotNames)[number];

const slotsOf = new WeakMap<LexicalEditor, Record<SlotName, BlockSlots>>();

export function blockSlots(editor: LexicalEditor, name: SlotName): BlockSlots {
  const current = slotsOf.get(editor) ?? {
    caption: new BlockSlots(),
    head: new BlockSlots(),
    foot: new BlockSlots(),
  };
  slotsOf.set(editor, current);
  return current[name];
}
