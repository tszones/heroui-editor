import type { TableCellNode } from '@lexical/table';
import {
  $copyNode,
  $createParagraphNode,
  $isElementNode,
  $isParagraphNode,
  type ElementFormatType,
} from 'lexical';

/** One line without text. An image or another block is content too. */
export function $isEmptyCell(cell: TableCellNode): boolean {
  const line = cell.getFirstChild();
  return (
    cell.getChildrenSize() <= 1 &&
    (line === null || ($isParagraphNode(line) && line.isEmpty()))
  );
}

/** Empties cells and keeps how their first line is aligned. */
export function $clearCells(cells: readonly TableCellNode[]): void {
  for (const cell of cells) {
    if ($isEmptyCell(cell)) continue;
    const first = cell.getFirstChild();
    const line = $isParagraphNode(first)
      ? $copyNode(first)
      : $createParagraphNode();
    cell.splice(0, cell.getChildrenSize(), [line]);
  }
}

/** Aligns everything in the cells. An empty format follows the text. */
export function $alignCells(
  cells: readonly TableCellNode[],
  format: ElementFormatType
): void {
  for (const cell of cells)
    for (const child of cell.getChildren())
      if ($isElementNode(child) && !child.isInline()) child.setFormat(format);
}
