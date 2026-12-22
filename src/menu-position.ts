import type { CSSProperties } from 'react';
import { dockedTop } from './selection-toolbar-measure.ts';

/** The menu lines up with the side the document starts from. */
function readsRightToLeft({ anchorNode }: Selection): boolean {
  const root = anchorNode?.parentElement?.closest('[contenteditable="true"]');
  return Boolean(root && getComputedStyle(root).direction === 'rtl');
}

/** Fixed menu geometry shared by the built-in slash and host trigger menus. */
export function readMenuPosition(maxHeight?: number): CSSProperties | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  const width = Math.min(264, window.innerWidth - 16);
  const start = readsRightToLeft(selection) ? rect.right - width : rect.left;
  const left = Math.min(Math.max(start, 8), window.innerWidth - width - 8);
  // The part one can see: a phone keeps the window as tall under its keyboard.
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const height = viewport?.height ?? window.innerHeight;
  const bottom = Math.min(top + height, dockedTop());
  const above = rect.top - top - 14;
  const below = bottom - rect.bottom - 14;
  const limit =
    maxHeight === undefined ? Number.POSITIVE_INFINITY : Math.max(0, maxHeight);
  return below < (maxHeight ?? 320) && above > below
    ? {
        bottom: window.innerHeight - rect.top + 6,
        left,
        maxHeight: Math.min(limit, above),
      }
    : {
        top: rect.bottom + 6,
        left,
        maxHeight: Math.max(0, Math.min(limit, below)),
      };
}

export function sameMenuPosition(
  before: CSSProperties | null | undefined,
  after: CSSProperties | null
): boolean {
  if (!before || !after) return false;
  return (['top', 'bottom', 'left'] as const).every((edge) => {
    const [was, is] = [before[edge], after[edge]];
    if (was === undefined || is === undefined) return was === is;
    return Math.abs(Number(was) - Number(is)) < 1;
  });
}
