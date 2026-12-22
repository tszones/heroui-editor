import { createDOMRange } from '@lexical/selection';
import { $getNodeByKey, type LexicalEditor } from 'lexical';

import type { TextMatch } from './find-text.ts';
import { styleHighlights } from './highlight-styles.ts';
import { scrollerOf } from './outline-position.ts';
import { readVisibleArea } from './selection-toolbar-measure.ts';

export function $matchRange(editor: LexicalEditor, match: TextMatch) {
  const first = match.parts[0];
  const last = match.parts[match.parts.length - 1];
  const start = $getNodeByKey(first.key);
  const end = $getNodeByKey(last.key);
  if (!start || !end) return null;
  return createDOMRange(editor, start, first.from, end, last.to);
}

/** On a phone the panel can cover the lower part of the text. */
function visibleBottom(box: DOMRect, panel: HTMLElement) {
  const cover = panel.getBoundingClientRect();
  const isSheet =
    cover.width > box.width * 0.9 && cover.top > box.top + box.height / 4;
  return isSheet ? Math.min(box.bottom, cover.top) : box.bottom;
}

/** A floating box over the match: move the text down until it shows. */
function uncover(range: Range, root: HTMLElement, panel: HTMLElement) {
  const viewport = root.closest<HTMLElement>('[data-editor-scroll]');
  if (!viewport || panel.dataset.editorPanel !== 'float') return;
  const rect = range.getBoundingClientRect();
  const cover = panel.getBoundingClientRect();
  if (rect.right < cover.left || rect.left > cover.right) return;
  const distance = cover.bottom + 8 - rect.top;
  if (distance <= 0 || rect.bottom < cover.top) return;
  const missing = distance - viewport.scrollTop;
  viewport.scrollTop -= distance;
  if (missing > 0) viewport.style.paddingTop = `${missing}px`;
}

/** An editor that grows with its text is moved by the page around it. */
function revealInPage(range: Range, root: HTMLElement) {
  const scroller = scrollerOf(root);
  if (scroller.matches('[data-editor-scroll]')) return;
  const { top, bottom } = readVisibleArea(root, null);
  const rect = range.getBoundingClientRect();
  if (rect.top >= top && rect.bottom <= bottom) return;
  scroller.scrollBy({
    top: rect.top - (top + bottom - rect.height) / 2,
    behavior: 'instant',
  });
}

function revealMatch(range: Range, root: HTMLElement, panel: HTMLElement) {
  revealInPage(range, root);
  const viewport = root.closest<HTMLElement>('[data-editor-scroll]');
  if (!viewport) return;
  const rect = range.getBoundingClientRect();
  const box = viewport.getBoundingClientRect();
  const bottom = visibleBottom(box, panel);
  if (rect.top < box.top || rect.bottom > bottom) {
    viewport.scrollTop +=
      rect.top - box.top - (bottom - box.top - rect.height) / 2;
  }
  const cell = range.startContainer.parentElement?.closest('td, th');
  const scroller = cell?.closest('table')?.parentElement;
  if (scroller && scroller.scrollWidth > scroller.clientWidth) {
    const bounds = scroller.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right) {
      scroller.scrollLeft +=
        rect.left - bounds.left - (bounds.width - rect.width) / 2;
    }
  }
}

// The highlight registry belongs to the document. Only remove this editor's
// ranges, so multiple open panels can coexist without touching each other.
export function addHighlights(name: string, ranges: Range[], priority: number) {
  if (!CSS.highlights || !ranges.length) return () => {};
  styleHighlights();
  const group = CSS.highlights.get(name) ?? new Highlight();
  group.priority = priority;
  for (const range of ranges) group.add(range);
  CSS.highlights.set(name, group);
  return () => {
    for (const range of ranges) group.delete(range);
    if (!group.size) CSS.highlights.delete(name);
  };
}

/** Tied to the lifetime of the count output. Never writes document nodes. */
export function showMatches(
  editor: LexicalEditor,
  matches: TextMatch[],
  index: number,
  panel: HTMLElement
) {
  const root = editor.getRootElement();
  if (!root || !matches.length) return;
  const ranges = editor
    .getEditorState()
    .read(() => matches.map((match) => $matchRange(editor, match)));
  const active = ranges[index];
  const focused = root.ownerDocument.activeElement;
  if (active && panel.contains(focused)) revealMatch(active, root, panel);
  // Somebody writing in the text decides what is on the screen.
  if (active && !root.contains(focused)) uncover(active, root, panel);
  const rest = ranges.filter(
    (range): range is Range => range !== null && range !== active
  );
  const clear = addHighlights('heroui-find', rest, 0);
  const clearActive = addHighlights(
    'heroui-current',
    active ? [active] : [],
    1
  );
  return () => {
    const viewport = root.closest<HTMLElement>('[data-editor-scroll]');
    if (viewport) viewport.style.paddingTop = '';
    clear();
    clearActive();
  };
}
