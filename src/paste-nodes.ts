import { $isLinkNode, type LinkNode } from '@lexical/link';
import { $isTableNode } from '@lexical/table';
import { $isElementNode, type LexicalNode } from 'lexical';
import { $tidyBlocks } from './block-separate.ts';
import { normalizeUrl } from './link-url.ts';
import { $cleanFormats } from './paste-formats.ts';
import { $walkNodes } from './selection-text.ts';

function $cleanLink(link: LinkNode): void {
  const url = normalizeUrl(link.getURL());
  if (url) link.setURL(url);
  else {
    for (const child of link.getChildren()) link.insertBefore(child);
    link.remove(true);
  }
}

/** One copied cell is its text, not a table. */
function $unwrapSingleCell(node: LexicalNode): LexicalNode[] {
  if (!$isTableNode(node) || node.getChildrenSize() !== 1) return [node];
  const row = node.getFirstChild();
  const cell = $isElementNode(row) ? row.getFirstChild() : null;
  if (!$isElementNode(cell) || cell.getNextSibling()) return [node];
  const children = cell.getChildren();
  // Numbers sit on the right in a sheet, which means nothing in a document.
  for (const child of children) if ($isElementNode(child)) child.setFormat('');
  return children;
}

/** Fits imported nodes to what this editor can show and edit. */
export function $cleanPastedNodes(nodes: LexicalNode[]): LexicalNode[] {
  const result = $tidyBlocks(nodes.flatMap($unwrapSingleCell));
  $cleanFormats(result);
  return $cleanLinks(result);
}

/** Removes links that may not be stored. Their words stay. */
export function $cleanLinks(nodes: LexicalNode[]): LexicalNode[] {
  const links: LinkNode[] = [];
  for (const node of nodes)
    $walkNodes(node, (child) => {
      if ($isLinkNode(child)) links.push(child);
    });
  for (const link of links) if (link.getParent()) $cleanLink(link);
  return nodes.flatMap((node) => {
    if (!$isLinkNode(node)) return [node];
    const url = normalizeUrl(node.getURL());
    return url ? [node.setURL(url)] : node.getChildren();
  });
}
