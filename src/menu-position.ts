import type { CSSProperties } from 'react';
import { readScreenArea } from './selection-toolbar-measure.ts';
import { placeSlashMenu } from './slash-menu-geometry.ts';

const WIDTH = 264;
const HEIGHT = 320;

/** Where the built-in menus open: at the caret, by the rules of every menu. */
export function readMenuPosition(maxHeight?: number): CSSProperties | null {
  const selection = window.getSelection();
  const root = selection?.anchorNode?.parentElement?.closest<HTMLElement>(
    '[contenteditable="true"]'
  );
  if (!root || !selection?.rangeCount) return null;
  const area = readScreenArea(root);
  const { side, left, offset, ...room } = placeSlashMenu({
    placement: 'caret',
    caret: selection.getRangeAt(0).getBoundingClientRect(),
    panel: {
      width: Math.min(WIDTH, area.right - area.left - 16),
      height: maxHeight ?? HEIGHT,
    },
    area,
    rtl: getComputedStyle(root).direction === 'rtl',
  });
  const height = Math.min(room.maxHeight, maxHeight ?? room.maxHeight);
  return side === 'below'
    ? { top: area.top + offset, left, maxHeight: height }
    : {
        bottom: window.innerHeight - area.bottom + offset,
        left,
        maxHeight: height,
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
