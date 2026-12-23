import { $isTableNode } from '@lexical/table';
import {
  $getNodeByKey,
  type EditorState,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { $measureTable } from './table-boxes.ts';
import type { TableElements } from './table-elements.ts';
import { cellsInside, createLineGhost } from './table-ghost.ts';
import { end, type TableGrid } from './table-grid.ts';
import { $lookAtGrid } from './table-grid-view.ts';
import { headerLines, type LineRange } from './table-lines.ts';

export interface HeaderCopy {
  wrapper: HTMLElement;
  /** Looks like the box around the table, with nothing but the header in it. */
  box: HTMLElement;
  /** The header cells of the document. */
  sources: HTMLElement[];
  /** Which cell each copied one stands for. */
  keys: Map<Element, NodeKey>;
  signature: string;
}

interface Header {
  grid: TableGrid;
  rows: LineRange;
  sources: HTMLElement[];
}

/** The header rows, unless they are missing or reach into the body. */
function $findHeader(
  editor: LexicalEditor,
  { key }: TableElements
): Header | null {
  const table = $getNodeByKey(key);
  if (!$isTableNode(table)) return null;
  const grid = $lookAtGrid(table);
  const count = headerLines(grid, 0);
  if (count === 0 || count === grid.size[0]) return null;
  if (grid.cells.some((cell) => cell.start[0] < count && end(cell, 0) > count))
    return null;
  const rows = { first: 0, last: count - 1 };
  const sources = cellsInside(grid, 0, rows).flatMap(({ node }) => {
    const element = node && editor.getElementByKey(node.getKey());
    return element ? [element] : [];
  });
  return { grid, rows, sources };
}

/** Reading a long table takes a while, and scrolling asks for every frame. */
const found = new WeakMap<
  LexicalEditor,
  { state: EditorState; headers: Map<NodeKey, Header | null> }
>();

function findHeader(
  editor: LexicalEditor,
  elements: TableElements
): Header | null {
  const state = editor.getEditorState();
  const last = found.get(editor);
  const headers = last?.state === state ? last.headers : new Map();
  found.set(editor, { state, headers });
  const known = headers.get(elements.key);
  // A document that is mounted again has new elements for the same state.
  if (known !== undefined && (known?.sources[0]?.isConnected ?? true))
    return known;
  const header = state.read(() => $findHeader(editor, elements), { editor });
  headers.set(elements.key, header);
  return header;
}

/** Where the header of a table is in the window. */
export function readHeader(
  editor: LexicalEditor,
  elements: TableElements
): { top: number; height: number } | null {
  const header = findHeader(editor, elements);
  if (!header) return null;
  const [first] = header.sources;
  const row = first?.parentElement;
  // A style can lay a table out as cards, which have no header row.
  if (!row || getComputedStyle(row).display !== 'table-row') return null;
  const { top } = first.getBoundingClientRect();
  const bottom = Math.max(
    ...header.sources.map((cell) => cell.getBoundingClientRect().bottom)
  );
  return { top, height: bottom - top };
}

/** The copy that is shown, or a new one when the header has changed. */
export function sameHeader(
  editor: LexicalEditor,
  container: HTMLElement,
  elements: TableElements,
  current: HeaderCopy | null
): HeaderCopy | null {
  const { wrapper, table } = elements;
  const header = findHeader(editor, elements);
  if (!header) return null;
  const { grid, rows, sources } = header;
  const signature = [
    wrapper.className,
    (table.cloneNode(false) as HTMLElement).outerHTML,
    ...sources.map((cell) => `${cell.offsetWidth} ${cell.outerHTML}`),
  ].join('\n');
  if (current?.wrapper === wrapper && current.signature === signature)
    return current;
  return editor.getEditorState().read(
    () => {
      const boxes = $measureTable(editor, container, elements, grid);
      if (!boxes) return null;
      const ghost = createLineGhost(editor, table, { grid, boxes }, 0, rows);
      const box = wrapper.cloneNode(false) as HTMLElement;
      box.removeAttribute('tabindex');
      box.appendChild(ghost);
      // Styles draw the last row of a table without a line below it.
      ghost.insertRow().hidden = true;
      for (const link of box.querySelectorAll<HTMLElement>('a, button, input'))
        link.tabIndex = -1;
      const cells = cellsInside(grid, 0, rows);
      const keys = new Map<Element, NodeKey>();
      for (const [index, cell] of ghost.querySelectorAll('td, th').entries()) {
        const key = cells[index]?.node?.getKey();
        if (key) keys.set(cell, key);
      }
      return { wrapper, box, sources, keys, signature };
    },
    { editor }
  );
}
