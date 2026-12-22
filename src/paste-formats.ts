import { $isLinkNode } from '@lexical/link';
import { $isHeadingNode } from '@lexical/rich-text';
import { $isTableCellNode, $isTableNode } from '@lexical/table';
import {
  $isElementNode,
  $isTextNode,
  type ElementNode,
  type LexicalNode,
  type TextFormatType,
} from 'lexical';
import { $walkNodes } from './selection-text.ts';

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
  // Widths and fills are measured for a page of another size and color.
  if ($isTableNode(node)) node.setColWidths(undefined);
  if ($isTableCellNode(node)) {
    node.setWidth(undefined);
    node.setBackgroundColor(keepThemeColor(node.getBackgroundColor()));
    node.setVerticalAlign(undefined);
  }
}

/** Removes the look of the source page and keeps the emphasis in the text. */
export function $cleanFormats(nodes: LexicalNode[]): void {
  for (const node of nodes) $walkNodes(node, $cleanFormat);
}
