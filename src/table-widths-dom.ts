import { $isTableNode } from '@lexical/table';
import { $getNodeByKey, type LexicalEditor, setDOMUnmanaged } from 'lexical';

import { $measureColumns } from './table-boxes.ts';
import type { TableElements } from './table-elements.ts';
import { $lookAtGrid } from './table-grid-view.ts';
import { minColumnWidth, wholeWidths } from './table-widths.ts';

/** Widest a double click makes a column. Longer text wraps. */
const widestFit = 480;

/** The width a table that fills the page gets, in px. */
export function pageWidth({ wrapper, table }: TableElements): number {
  if (wrapper === table) return table.offsetWidth;
  const parent = wrapper.parentElement;
  const frame = wrapper.offsetWidth - wrapper.clientWidth;
  // A table that ends with its columns can be narrower than the page.
  const page = parent
    ? parent.clientWidth -
      Number.parseFloat(getComputedStyle(parent).paddingInlineStart) -
      Number.parseFloat(getComputedStyle(parent).paddingInlineEnd)
    : wrapper.offsetWidth;
  return page - frame;
}

/**
 * Shows widths before they are saved. Only the columns and the box change, so
 * text, caret and undo history are left alone until the pointer is released.
 */
export function previewWidths({ wrapper, table }: TableElements) {
  const saved = table.querySelector<HTMLElement>(':scope > colgroup');
  const group = saved ?? document.createElement('colgroup');
  const before = [...group.children].map((column) => column.cloneNode());
  const hadWidths = table.hasAttribute('data-table-widths');
  let isFit: boolean | null = null;

  const show = (widths: readonly number[], fit: boolean) => {
    if (!group.isConnected) {
      setDOMUnmanaged(group);
      table.insertBefore(group, table.firstElementChild);
    }
    if (!hadWidths && isFit === null)
      table.toggleAttribute('data-table-widths', true);
    while (group.children.length < widths.length)
      group.appendChild(document.createElement('col'));
    for (const [column, width] of wholeWidths(widths).entries())
      (group.children[column] as HTMLElement).style.width = `${width}px`;
    if (fit === isFit) return;
    isFit = fit;
    wrapper.dataset.tablePreview = fit ? 'fit' : 'full';
  };
  const restore = () => {
    if (saved) saved.replaceChildren(...before);
    else group.remove();
    if (!hadWidths) table.toggleAttribute('data-table-widths', false);
    delete wrapper.dataset.tablePreview;
  };
  /**
   * Saves what is shown. The columns stay in place meanwhile, or a long table
   * would be laid out twice more: without the new widths, and with them again.
   */
  const keep = (save: () => boolean) => {
    let isSaved = false;
    try {
      isSaved = save();
    } finally {
      if (isSaved) delete wrapper.dataset.tablePreview;
      else restore();
    }
  };
  return { show, restore, keep };
}

/** Widths as they are on the page, saved or not. */
export const readColumnWidths = (
  editor: LexicalEditor,
  elements: TableElements
): number[] =>
  editor.getEditorState().read(
    () => {
      const node = $getNodeByKey(elements.key);
      return $isTableNode(node)
        ? $measureColumns(editor, elements, $lookAtGrid(node))
        : [];
    },
    { editor }
  );

/**
 * The width every column needs to show its text on as few lines as possible.
 * The page is laid out once without wrapping, and put back before it is drawn.
 */
export function readContentWidths(
  editor: LexicalEditor,
  elements: TableElements
): number[] {
  const { wrapper, table } = elements;
  const hadWidths = table.hasAttribute('data-table-widths');
  table.toggleAttribute('data-table-widths', false);
  wrapper.dataset.tablePreview = 'content';
  const widths = readColumnWidths(editor, elements);
  table.toggleAttribute('data-table-widths', hadWidths);
  delete wrapper.dataset.tablePreview;
  return widths.map((width) =>
    Math.min(Math.max(Math.ceil(width), minColumnWidth), widestFit)
  );
}
