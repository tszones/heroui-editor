import { footOf, isSticky, scrollBoxOf } from './editor-view.ts';
import type { Area } from './selection-toolbar-geometry.ts';
import { readVisibleArea } from './window-area.ts';

/** Between the bars, the part where text can be read. */
export function readTextArea(root: HTMLElement): Area {
  const area = readVisibleArea(root, null);
  const scroller = root.closest('[data-editor-scroll]') ?? root;
  const foot = footOf(root);
  const box = scrollBoxOf(scroller)?.getBoundingClientRect();
  const bottoms = [
    area.bottom,
    scroller.getBoundingClientRect().bottom,
    foot && isSticky(foot) ? foot.getBoundingClientRect().top : area.bottom,
    box?.bottom ?? area.bottom,
  ];
  return {
    ...area,
    top: Math.max(area.top, box?.top ?? area.top),
    bottom: Math.min(...bottoms),
  };
}
