import { createDOMRange } from '@lexical/selection';
import { $getNodeByKey, type LexicalEditor } from 'lexical';

import type { TextMatch } from './find-text.ts';
import { styleHighlights } from './highlight-styles.ts';

export function $matchRange(editor: LexicalEditor, match: TextMatch) {
  const first = match.parts[0];
  const last = match.parts[match.parts.length - 1];
  const start = $getNodeByKey(first.key);
  const end = $getNodeByKey(last.key);
  if (!start || !end) return null;
  return createDOMRange(editor, start, first.from, end, last.to);
}

function revealMatch(range: Range, root: HTMLElement) {
  const viewport = root.closest<HTMLElement>('[data-editor-scroll]');
  if (!viewport) {
    range.startContainer.parentElement?.scrollIntoView({ block: 'nearest' });
    return;
  }
  const rect = range.getBoundingClientRect();
  const box = viewport.getBoundingClientRect();
  if (rect.top < box.top || rect.bottom > box.bottom) {
    viewport.scrollTop += rect.top - box.top - (box.height - rect.height) / 2;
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
  if (active && panel.contains(root.ownerDocument.activeElement)) {
    revealMatch(active, root);
  }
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
    clear();
    clearActive();
  };
}
