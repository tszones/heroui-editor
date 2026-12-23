import type { LexicalEditor, NodeKey } from 'lexical';

export interface TableElements {
  key: NodeKey;
  /** The box that scrolls sideways. */
  wrapper: HTMLElement;
  table: HTMLTableElement;
}

/** Whether a style shows the rows as cards. Then no column has a width. */
export function hasCardRows(table: HTMLTableElement): boolean {
  const row = table.querySelector('tr');
  return row !== null && getComputedStyle(row).display !== 'table-row';
}

export function tableElements(
  editor: LexicalEditor,
  key: NodeKey
): TableElements | null {
  const wrapper = editor.getElementByKey(key);
  if (!wrapper) return null;
  const table =
    wrapper instanceof HTMLTableElement
      ? wrapper
      : wrapper.querySelector('table');
  return table && { key, wrapper, table };
}
