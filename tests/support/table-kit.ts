import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import {
  $createTableCellNode,
  $createTableNode,
  $createTableRowNode,
  $createTableSelectionFrom,
  $isTableCellNode,
  $isTableNode,
  registerTablePlugin,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $nodesOfType,
  $setSelection,
  createEditor,
  type LexicalEditor,
  type NodeKey,
  type SerializedLexicalNode,
} from 'lexical';

export interface SavedCell {
  type: string;
  colSpan?: number;
  rowSpan?: number;
  headerState?: number;
  backgroundColor?: string | null;
  verticalAlign?: string;
  width?: number;
  children: { format?: string }[];
}
export interface SavedTable {
  type: string;
  colWidths?: number[];
  children: { type: string; children: SavedCell[] }[];
}

/** `2x1:text` is a cell over two columns and one row. */
export type CellSource = string;

/** An editor without a page, with undo and the rules that keep tables whole. */
export function createTableEditor() {
  const editor = createEditor({
    nodes: [
      TableNode,
      TableRowNode,
      TableCellNode,
      LinkNode,
      ListNode,
      ListItemNode,
    ],
    onError: (error) => {
      throw error;
    },
  });
  registerTablePlugin(editor);
  registerHistory(editor, createEmptyHistoryState(), 0);
  return editor;
}

function $cell(source: CellSource, header: number) {
  const match = /^(\d+)x(\d+):(.*)$/s.exec(source);
  const [colSpan, rowSpan, text] = match
    ? [Number(match[1]), Number(match[2]), match[3]]
    : [1, 1, source];
  const cell = $createTableCellNode(header as 0 | 1 | 2 | 3, colSpan);
  const line = $createParagraphNode();
  if (text) line.append($createTextNode(text));
  return cell.setRowSpan(rowSpan).append(line);
}

interface TableLook {
  headerRow?: boolean;
  widths?: number[];
}

export function $createTable(
  rows: readonly (readonly CellSource[])[],
  { headerRow = false, widths }: TableLook = {}
): TableNode {
  const table = $createTableNode();
  for (const [y, row] of rows.entries()) {
    const header = headerRow && y === 0 ? 1 : 0;
    table.append(
      $createTableRowNode().append(...row.map((text) => $cell(text, header)))
    );
  }
  return widths ? table.setColWidths(widths) : table;
}

/** Puts one table in the document, one text line above and one below. */
export function $writeTable(
  rows: readonly (readonly CellSource[])[],
  look?: TableLook
): TableNode {
  const table = $createTable(rows, look);
  const line = (text: string) =>
    $createParagraphNode().append($createTextNode(text));
  $getRoot().clear().append(line('above'), table, line('below'));
  return table;
}

export function writeTable(
  editor: LexicalEditor,
  rows: readonly (readonly CellSource[])[],
  look?: TableLook
): void {
  editor.update(() => void $writeTable(rows, look), { discrete: true });
}

const isTable = (node: SerializedLexicalNode): node is SerializedTable =>
  node.type === 'table';
type SerializedTable = SerializedLexicalNode & SavedTable;

export function savedTable(editor: LexicalEditor): SavedTable | null {
  const { children } = editor.getEditorState().toJSON().root;
  return children.find(isTable) ?? null;
}

const textOf = (node: unknown): string => {
  const { text, children } = node as { text?: string; children?: unknown[] };
  return text ?? (children ?? []).map(textOf).join('/');
};

/** The table the way `writeTable` takes it. */
export function readTable(editor: LexicalEditor): CellSource[][] {
  return (savedTable(editor)?.children ?? []).map(({ children }) =>
    children.map(({ colSpan = 1, rowSpan = 1, children: blocks }) => {
      const text = blocks.map(textOf).filter(Boolean).join('+');
      return colSpan * rowSpan > 1 ? `${colSpan}x${rowSpan}:${text}` : text;
    })
  );
}

/** What is wrong with a saved table, worked out without the editor's code. */
export function tableProblem(table: SavedTable): string | null {
  const taken: boolean[][] = table.children.map(() => []);
  const starts = new Set<number>();
  for (const [y, row] of table.children.entries()) {
    if (row.type !== 'tablerow') return `row ${y} is a ${row.type}`;
    if (row.children.length === 0) return `row ${y} is empty`;
    let x = 0;
    for (const { type, colSpan = 1, rowSpan = 1, children } of row.children) {
      if (type !== 'tablecell') return `row ${y} holds a ${type}`;
      if (children.length === 0) return `a cell in row ${y} has no line`;
      while (taken[y][x]) x++;
      starts.add(x);
      for (let i = y; i < y + rowSpan; i++)
        for (let j = x; j < x + colSpan; j++) {
          if (!taken[i]) return `a cell in row ${y} hangs below the table`;
          if (taken[i][j]) return `two cells on ${i}, ${j}`;
          taken[i][j] = true;
        }
    }
  }
  const columns = taken[0]?.length ?? 0;
  for (const [y, row] of taken.entries())
    if (
      row.length !== columns ||
      row.includes(false) ||
      Object.keys(row).length !== columns
    )
      return `row ${y} covers ${Object.keys(row).length} of ${columns} columns`;
  if (starts.size !== columns) return 'a column without a cell of its own';
  if (table.colWidths && table.colWidths.length !== columns)
    return `${table.colWidths.length} widths for ${columns} columns`;
  return null;
}

/** Keys of all cells, row by row. */
export function cellKeys(editor: LexicalEditor): NodeKey[] {
  return editor.read(() => {
    const table = $getRoot().getChildren().find($isTableNode);
    return (table?.getChildren() ?? []).flatMap((row) =>
      (row as TableRowNode)
        .getChildren()
        .filter($isTableCellNode)
        .map((cell) => cell.getKey())
    );
  });
}

export function selectCells(
  editor: LexicalEditor,
  from: NodeKey,
  to: NodeKey
): void {
  editor.update(
    () => {
      const cells = $nodesOfType(TableCellNode);
      const [first, last] = [from, to].map((key) =>
        cells.find((cell) => cell.getKey() === key)
      );
      const table = first?.getParent()?.getParent();
      if (first && last && $isTableNode(table))
        $setSelection($createTableSelectionFrom(table, first, last));
    },
    { discrete: true }
  );
}
