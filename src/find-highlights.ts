import { createDOMRange } from '@lexical/selection';
import { $getNodeByKey, type LexicalEditor } from 'lexical';

import { $matchText, type TextMatch } from './find-text.ts';
import { styleHighlights } from './highlight-styles.ts';
import { scrollerOf } from './outline-position.ts';
import { pinnedHeaderEnd } from './pinned-bars.ts';
import { openSectionsAround } from './section-open.ts';
import { readSelectionRect } from './selection-toolbar-measure.ts';
import { frozenCell, isFrozenCell } from './table-frozen-cell.ts';
import { readTextArea } from './text-area.ts';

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
  const scroller = scrollerOf(root);
  const rect = range.getBoundingClientRect();
  const cover = panel.getBoundingClientRect();
  if (rect.right < cover.left || rect.left > cover.right) return;
  const distance = cover.bottom + 8 - rect.top;
  if (distance <= 0 || rect.bottom < cover.top) return;
  const missing = distance - scroller.scrollTop;
  scroller.scrollBy({ top: -distance, behavior: 'instant' });
  if (missing > 0) viewport.style.paddingTop = `${missing}px`;
}

/** How far to scroll for a match between these two lines, or 0. */
function distanceTo(rect: DOMRect, top: number, bottom: number): number {
  if (rect.top >= top && rect.bottom <= bottom) return 0;
  const middle = (top + bottom - rect.height) / 2;
  // Just above, in a paragraph one still reads: nobody wants to go back for it.
  if (rect.top < top && rect.top > 2 * top - middle) return rect.top - top - 8;
  return rect.top - middle;
}

/** Below the header of a long table, with room for the top of a cell. */
const readableFrom = (root: HTMLElement, top: number) =>
  Math.max(top, pinnedHeaderEnd(root) + 8);

/** An editor that grows with its text is moved by the page around it. */
function revealInPage(range: Range, root: HTMLElement, panel: HTMLElement) {
  const scroller = scrollerOf(root);
  if (scroller.matches('[data-editor-scroll]')) return;
  const { top, bottom: end } = readTextArea(root);
  const { left, width } = root.getBoundingClientRect();
  const bottom = visibleBottom(new DOMRect(left, top, width, end - top), panel);
  const rect = range.getBoundingClientRect();
  const distance = distanceTo(rect, readableFrom(root, top), bottom);
  if (distance) scroller.scrollBy({ top: distance, behavior: 'instant' });
}

/** The part of a table that scrolls sideways, next to its first column. */
function revealInTable(range: Range) {
  const cell =
    range.startContainer.parentElement?.closest<HTMLElement>('td, th');
  const table = cell?.closest('table');
  const scroller = table?.parentElement;
  if (
    !cell ||
    !table ||
    !scroller ||
    scroller.scrollWidth <= scroller.clientWidth
  )
    return;
  const rect = range.getBoundingClientRect();
  let { left, right } = scroller.getBoundingClientRect();
  const first = frozenCell(table);
  if (first && !isFrozenCell(cell)) {
    const edge = first.getBoundingClientRect();
    if (getComputedStyle(table).direction === 'rtl') right = edge.left;
    else left = edge.right;
  }
  if (rect.left < left || rect.right > right)
    scroller.scrollLeft += rect.left - left - (right - left - rect.width) / 2;
}

function revealMatch(range: Range, root: HTMLElement, panel: HTMLElement) {
  revealInPage(range, root, panel);
  const viewport = root.closest<HTMLElement>('[data-editor-scroll]');
  if (!viewport) return;
  const rect = range.getBoundingClientRect();
  const box = viewport.getBoundingClientRect();
  const top = readableFrom(root, box.top);
  viewport.scrollTop += distanceTo(rect, top, visibleBottom(box, panel));
  revealInTable(range);
}

/**
 * Where a search starts: at the words it was opened with, or else at the first
 * line on the screen. Someone on the tenth page must not land on the first.
 */
export function readSearchStart(editor: LexicalEditor, hasWords: boolean) {
  const root = editor.getRootElement();
  if (!root) return 0;
  const words = hasWords ? readSelectionRect(editor) : null;
  const top = words?.top ?? readableFrom(root, readTextArea(root).top);
  const lines = editor.getEditorState().read(() => $matchText(/.+/gsu));
  for (const { start, parts } of lines) {
    let before = 0;
    for (const { key, from, to } of parts) {
      const text = textOf(editor.getElementByKey(key));
      const box = text?.parentElement?.getBoundingClientRect();
      if (text && box && box.height > 0 && box.bottom > top)
        return start + before + firstBelow(text, top);
      before += to - from;
    }
  }
  return 0;
}

const textOf = (element: HTMLElement | null) =>
  element &&
  document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode();

/** The first character of a long paragraph that is not above this line. */
function firstBelow(text: Node, top: number): number {
  const range = document.createRange();
  let [low, high] = [0, (text.nodeValue?.length ?? 1) - 1];
  while (low < high) {
    const middle = (low + high) >> 1;
    range.setStart(text, middle);
    range.setEnd(text, middle + 1);
    if (range.getBoundingClientRect().bottom > top) high = middle;
    else low = middle + 1;
  }
  return low;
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
  const focused = root.ownerDocument.activeElement;
  const current = matches[index];
  if (current && panel.contains(focused))
    openSectionsAround(editor, current.parts[0].key);
  const ranges = editor
    .getEditorState()
    .read(() => matches.map((match) => $matchRange(editor, match)));
  const active = ranges[index];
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
