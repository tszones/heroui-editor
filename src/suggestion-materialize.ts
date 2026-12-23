import {
  $createListItemNode,
  $createListNode,
  $isListNode,
} from '@lexical/list';
import { $createHeadingNode, $createQuoteNode } from '@lexical/rich-text';
import { $createParagraphNode } from 'lexical';
import { $listBlocks } from './block-tree.ts';
import type { SuggestionBlockNode } from './suggestion-block-node.tsx';

/** Replaces a pending block with the real Lexical block it proposed. */
export function materializeBlockNode(node: SuggestionBlockNode) {
  const type = node.getBlockType();
  const children = node.getChildren();
  if (type === 'bullet' || type === 'number' || type === 'check') {
    const list = $createListNode(type);
    const item = $createListItemNode();
    // New words for an entry that is done do not undo it.
    const before = node.getPreviousSibling();
    if (node.getChange() === 'replace' && $isListNode(before))
      item.setChecked($listBlocks(before).at(-1)?.getChecked());
    node.replace(list);
    item.append(...children);
    list.append(item);
    return;
  }
  const block =
    type === 'h1' || type === 'h2' || type === 'h3' || type === 'h4'
      ? $createHeadingNode(type)
      : type === 'quote'
        ? $createQuoteNode()
        : $createParagraphNode();
  node.replace(block, true);
}
