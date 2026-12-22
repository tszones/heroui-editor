import { $isQuoteNode, type QuoteNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $isParagraphNode,
  type LexicalNode,
} from 'lexical';

/** Lets a quote hold blocks. Its text becomes the first paragraph. */
export function $openQuote(quote: QuoteNode): void {
  if (quote.isShadowRoot()) return;
  const text = quote.getChildren();
  quote.setIsShadowRoot(true);
  if (text.length === 0) return;
  const paragraph = $createParagraphNode();
  quote.append(paragraph);
  paragraph.append(...text);
}

/** A quote left with one plain paragraph goes back to being a line of text. */
export function $settleQuote(node: LexicalNode): void {
  if (!$isQuoteNode(node) || !node.isShadowRoot()) return;
  const [only, ...others] = node.getChildren();
  if (!only) {
    node.remove(true);
    return;
  }
  if (others.length > 0 || !$isParagraphNode(only)) return;
  if (only.getFormatType() || only.getIndent()) return;
  const text = only.getChildren();
  only.remove(true);
  node.setIsShadowRoot(false).append(...text);
}
