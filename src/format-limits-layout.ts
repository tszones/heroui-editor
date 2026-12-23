import { ListNode } from '@lexical/list';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import {
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  TableCellHeaderStates,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import { $findMatchingParent, mergeRegister } from '@lexical/utils';
import {
  $createLineBreakNode,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  type ElementFormatType,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  ParagraphNode,
} from 'lexical';
import { $asParagraphs } from './block-limits-text.ts';
import { $readBlockLook, $writeBlockLook } from './block-style-state.ts';
import { $isCalloutNode, CalloutNode } from './callout-node.ts';
import { isFormatAllowed } from './format-access.ts';
import { ImageNode } from './image-node.tsx';
import { $isKept, $savedNode, isOpening } from './node-before.ts';
import { $repairTable } from './table-grid.ts';
import { $writeTableWidths } from './table-widths.ts';

const $cellsOf = (table: TableNode): TableCellNode[][] =>
  table
    .getChildren()
    .filter($isTableRowNode)
    .map((row) => row.getChildren().filter($isTableCellNode));

const headerOf = (row: number) =>
  row === 0 ? TableCellHeaderStates.ROW : TableCellHeaderStates.NO_STATUS;

const $isPlainCell = (cell: TableCellNode, row: number) =>
  cell.getColSpan() === 1 &&
  cell.getRowSpan() === 1 &&
  cell.getHeaderStyles() === headerOf(row) &&
  !cell.getBackgroundColor() &&
  !cell.getVerticalAlign();

function $isPlainTable(table: TableNode): boolean {
  const { caption, options } = $readBlockLook(table);
  return (
    !table.getColWidths() &&
    table.getFrozenColumns() === 0 &&
    !caption &&
    Object.keys(options).length === 0 &&
    $cellsOf(table).every((cells, row) =>
      cells.every((cell) => $isPlainCell(cell, row))
    )
  );
}

/** A saved table with merged cells or colors keeps them. */
function $limitTable(editor: LexicalEditor, node: LexicalNode) {
  const table = $findMatchingParent(node, $isTableNode);
  if (!table?.isAttached() || isOpening(editor) || $isPlainTable(table)) return;
  const wasPlain = $savedNode(
    editor,
    table,
    (saved) => $isTableNode(saved) && $isPlainTable(saved)
  );
  if (wasPlain !== false) $plainTable(table);
}

/** One header row, equal cells and no look of its own. */
function $plainTable(table: TableNode) {
  const cells = $cellsOf(table).flat();
  const merged = cells.filter(
    (cell) => cell.getColSpan() > 1 || cell.getRowSpan() > 1
  );
  for (const cell of merged) cell.setColSpan(1).setRowSpan(1);
  if (merged.length > 0) $repairTable(table);
  if (table.getColWidths())
    $writeTableWidths(table, { widths: null, fit: false });
  if (table.getFrozenColumns() > 0) table.setFrozenColumns(0);
  const look = $readBlockLook(table);
  if (look.caption || Object.keys(look.options).length > 0)
    $writeBlockLook(table, { options: {}, caption: '' });
  for (const [index, row] of $cellsOf(table).entries())
    for (const cell of row) $plainCell(cell, index);
}

function $plainCell(cell: TableCellNode, row: number) {
  const header = headerOf(row);
  if (cell.getHeaderStyles() !== header) cell.setHeaderStyles(header);
  if (cell.getBackgroundColor()) cell.setBackgroundColor(null);
  if (cell.getVerticalAlign()) cell.setVerticalAlign(undefined);
}

const columnAlignments: readonly ElementFormatType[] = [
  'left',
  'center',
  'right',
];

/** Markdown aligns whole columns, here as the header cell. Empty elsewhere. */
export function $columnAlignment(node: LexicalNode): ElementFormatType {
  const cell = node.getParent();
  const table = cell?.getParent()?.getParent();
  if (!$isTableCellNode(cell) || !$isTableNode(table)) return '';
  const header = table.getFirstChild();
  const top = $isTableRowNode(header)
    ? header.getChildAtIndex(cell.getIndexWithinParent())
    : null;
  const block = $isTableCellNode(top) ? top.getFirstChild() : null;
  const alignment = $isElementNode(block) ? block.getFormatType() : '';
  return columnAlignments.includes(alignment) ? alignment : '';
}

/** A cell holds text, code and pictures. Other blocks turn into paragraphs. */
function $limitCellBlock(editor: LexicalEditor, node: LexicalNode) {
  if (!$isTableCellNode(node.getParent()) || $isKept(editor, node)) return;
  for (const block of $asParagraphs(editor, node, () => false))
    node.insertBefore(block, false);
  node.remove();
}

const imageFormats = [
  ['displayWidth', 'imageLayout'],
  ['align', 'imageLayout'],
  ['row', 'imageLayout'],
  ['rowShare', 'imageLayout'],
  ['link', 'link'],
] as const;

function $limitImage(editor: LexicalEditor, node: ImageNode) {
  if (isOpening(editor)) return;
  const image = node.getImage();
  const saved = $savedNode(editor, node, (before) =>
    before instanceof ImageNode ? before.getImage() : null
  );
  const change = imageFormats
    .filter(
      ([field, format]) =>
        image[field] !== undefined &&
        image[field] !== saved?.[field] &&
        !isFormatAllowed(editor, format)
    )
    .map(([field]) => [field, saved?.[field]]);
  if (change.length > 0) node.setImage(Object.fromEntries(change));
}

/** GitHub's alerts have four of the tones, each with its own icon. */
function $limitCallout(editor: LexicalEditor, node: CalloutNode) {
  if (isOpening(editor)) return;
  const saved = $savedNode(editor, node, (before) =>
    $isCalloutNode(before) ? [before.getTone(), before.getIcon()] : null
  );
  const tone = node.getTone();
  if (tone === 'neutral' && tone !== saved?.[0]) node.setTone('info');
  const icon = node.getIcon();
  if (icon && icon !== saved?.[1]) node.setIcon('');
}

/** Two paragraphs in a cell and one with a line break are the same Markdown. */
function $joinLines(editor: LexicalEditor, node: LexicalNode) {
  const before = node.getPreviousSibling();
  if (
    !$isParagraphNode(node) ||
    !$isParagraphNode(before) ||
    !$isTableCellNode(node.getParent()) ||
    $isKept(editor, node)
  )
    return;
  const selection = $getSelection();
  const isCaretHere =
    $isRangeSelection(selection) &&
    [selection.anchor, selection.focus].some(({ key }) =>
      node.is($getNodeByKey(key))
    );
  const size = before.getChildrenSize() + 1;
  before.append($createLineBreakNode(), ...node.getChildren());
  if (isCaretHere) before.select(size, size);
  node.remove();
}

const inCells: Klass<LexicalNode>[] = [
  CalloutNode,
  HeadingNode,
  ListNode,
  QuoteNode,
  TableNode,
];

const tableParts: Klass<LexicalNode>[] = [
  TableNode,
  TableRowNode,
  TableCellNode,
];

/** `tableLayout`, `imageLayout` and `calloutStyle`. */
export function registerLayoutLimits(editor: LexicalEditor): () => void {
  const has = (klass: Klass<LexicalNode>) => editor.hasNodes([klass]);
  const stop: (() => void)[] = [];
  if (!isFormatAllowed(editor, 'tableLayout') && has(TableNode))
    stop.push(
      ...inCells
        .filter(has)
        .map((klass) =>
          editor.registerNodeTransform(klass, (node) =>
            $limitCellBlock(editor, node)
          )
        ),
      editor.registerNodeTransform(ParagraphNode, (node) =>
        $joinLines(editor, node)
      ),
      ...tableParts.map((klass) =>
        editor.registerNodeTransform(klass, (node) => $limitTable(editor, node))
      )
    );
  if (!isFormatAllowed(editor, 'calloutStyle') && has(CalloutNode))
    stop.push(
      editor.registerNodeTransform(CalloutNode, (node) =>
        $limitCallout(editor, node)
      )
    );
  if (has(ImageNode))
    stop.push(
      editor.registerNodeTransform(ImageNode, (node) =>
        $limitImage(editor, node)
      )
    );
  return mergeRegister(...stop);
}
