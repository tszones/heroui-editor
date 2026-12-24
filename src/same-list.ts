import type { Klass, LexicalNode, LexicalNodeReplacement } from 'lexical';
import { useRef } from 'react';
import { useIsomorphicLayoutEffect } from './use-latest.ts';

type NodeEntry = Klass<LexicalNode> | LexicalNodeReplacement;

/** An inline replacement is a new object on every render, for the same nodes. */
export function isSameNode(one: NodeEntry, other: NodeEntry): boolean {
  if (one === other) return true;
  if (typeof one === 'function' || typeof other === 'function') return false;
  return one.replace === other.replace && one.withKlass === other.withKlass;
}

/**
 * Keeps the list of the last render while its entries are the same. An array
 * written inside a component is a new one on every render, and a new list makes
 * a new editor.
 */
export function useSameList<Entry>(
  list: readonly Entry[],
  isSame: (one: Entry, other: Entry) => boolean = Object.is
): readonly Entry[] {
  const kept = useRef(list);
  const isKept =
    kept.current.length === list.length &&
    kept.current.every((entry, index) => isSame(entry, list[index]));
  const next = isKept ? kept.current : list;
  useIsomorphicLayoutEffect(() => {
    kept.current = next;
  });
  return next;
}
