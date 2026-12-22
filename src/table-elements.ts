import type { LexicalEditor, NodeKey } from 'lexical';

export interface TableElements {
  key: NodeKey;
  /** The box that scrolls sideways. */
  wrapper: HTMLElement;
  table: HTMLTableElement;
}

export function tableElements(
  editor: LexicalEditor,
  key: NodeKey
): TableElements | null {
  const wrapper = editor.getElementByKey(key);
  const table =
    wrapper instanceof HTMLTableElement
      ? wrapper
      : wrapper?.querySelector('table');
  return wrapper && table ? { key, wrapper, table } : null;
}
