import { $isLinkNode } from '@lexical/link';
import { $isHeadingNode } from '@lexical/rich-text';
import { $isTableCellNode, $isTableNode, type TableNode } from '@lexical/table';
import {
  $isElementNode,
  $isTextNode,
  type ElementNode,
  type LexicalNode,
  type TextFormatType,
} from 'lexical';
import { $readBlockLook } from './block-style-state.ts';
import { $walkNodes } from './selection-text.ts';
import { minColumnWidth } from './table-widths.ts';

/** Browsers write the default alignment on every copied block. */
const defaultAlignments = new Set(['left', 'start', 'justify']);

/** Values from this editor use theme variables; others ignore dark mode. */
function keepThemeStyle(style: string): string {
  return style
    .split(';')
    .filter((declaration) => declaration.includes('var(--'))
    .map((declaration) => `${declaration.trim()};`)
    .join(' ');
}

const keepThemeColor = (color: string | null) =>
  color?.includes('var(--') ? color : null;

/** Headings and links draw this format themselves. */
function $dropImpliedFormat(parent: ElementNode, format: TextFormatType) {
  const texts = parent
    .getAllTextNodes()
    .filter((text) => text.getTextContent().trim());
  if (texts.every((text) => text.hasFormat(format)))
    for (const text of parent.getAllTextNodes())
      if (text.hasFormat(format)) text.toggleFormat(format);
}

/**
 * Columns of one width are what every application starts with, and the table
 * fills the page here. Somebody set the others.
 */
function $keepChosenWidths(table: TableNode): void {
  if ($readBlockLook(table).options.fitContent === true) return;
  const widths = table
    .getColWidths()
    ?.map((width) => Math.max(minColumnWidth, Math.round(width)));
  const isChosen =
    widths !== undefined && Math.max(...widths) > Math.min(...widths) * 1.05;
  table.setColWidths(isChosen ? widths : undefined);
}

function $cleanFormat(node: LexicalNode): void {
  if ($isTextNode(node)) {
    const style = node.getStyle();
    if (style) node.setStyle(keepThemeStyle(style));
    return;
  }
  if (!$isElementNode(node)) return;
  if (defaultAlignments.has(node.getFormatType())) node.setFormat('');
  if ($isHeadingNode(node)) $dropImpliedFormat(node, 'bold');
  if ($isLinkNode(node)) $dropImpliedFormat(node, 'underline');
  if ($isTableNode(node)) $keepChosenWidths(node);
  if ($isTableCellNode(node)) {
    node.setWidth(undefined);
    // Fills are chosen for a page of another color.
    node.setBackgroundColor(keepThemeColor(node.getBackgroundColor()));
    node.setVerticalAlign(undefined);
  }
}

/** Removes the look of the source page and keeps the emphasis in the text. */
export function $cleanFormats(nodes: LexicalNode[]): void {
  for (const node of nodes) $walkNodes(node, $cleanFormat);
}
