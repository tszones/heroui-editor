import { $getSelection, type EditorState, type LexicalEditor } from 'lexical';

import { caretRect } from './link-session.ts';
import { scrollerOf } from './outline-position.ts';
import { frozenCell, isFrozenCell } from './table-frozen-cell.ts';

/** Space between the caret and what stays in place, in px. */
const gap = 8;

export function $selectionMoved(before: EditorState, after: EditorState) {
  const previous = before.read($getSelection);
  const current = after.read($getSelection);
  return current !== null && !(previous && current.is(previous));
}

/** Scrolls a table sideways when its first column covers the cell in use. */
function revealBeside(root: HTMLElement, caret: DOMRect) {
  const at = document.getSelection()?.anchorNode;
  const element = at instanceof Element ? at : at?.parentElement;
  const cell = element?.closest<HTMLElement>('td, th');
  const table = cell?.closest('table');
  if (!cell || !table || !root.contains(table)) return;
  if (isFrozenCell(cell)) return;
  const frozen = frozenCell(table)?.getBoundingClientRect();
  const wrapper = table.parentElement;
  if (!frozen || !wrapper || wrapper.scrollWidth <= wrapper.clientWidth) return;
  // All of the cell, or the caret when there is no room for that.
  const box = cell.getBoundingClientRect();
  const fits = box.width + frozen.width < wrapper.clientWidth;
  const shown = fits ? box : caret;
  const isRtl = getComputedStyle(table).direction === 'rtl';
  const hidden = isRtl ? shown.right - frozen.left : frozen.right - shown.left;
  if (hidden > 0) wrapper.scrollLeft += isRtl ? hidden : -hidden;
}

/**
 * Lexical scrolls the caret to the edge of the text. A header or a column that
 * stays in view would still cover it there.
 */
export function revealCaret(
  editor: LexicalEditor,
  header: { top: number; height: number } | null
) {
  const root = editor.getRootElement();
  if (!root || document.activeElement !== root) return;
  const caret = caretRect(editor);
  if (!caret) return;
  revealBeside(root, caret);
  // Further up it is in the header itself, and Lexical scrolls there.
  if (!header || caret.bottom <= header.top) return;
  const hidden = header.top + header.height - caret.top + gap;
  if (hidden > 0)
    scrollerOf(root).scrollBy({ top: -hidden, behavior: 'instant' });
}
