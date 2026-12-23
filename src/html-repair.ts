import { $isListNode } from '@lexical/list';
import { $isHeadingNode, $isQuoteNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $getRoot,
  $isElementNode,
  $isLineBreakNode,
  $isParagraphNode,
  type ElementNode,
} from 'lexical';
import { $settleQuote } from './block-quote.ts';
import { $splitBlock } from './block-separate.ts';
import { $isBlock } from './is-block.ts';
import { $wrapLooseText } from './root-blocks.ts';

/** Lexical puts a divider or a formula of a callout or cell in a paragraph. */
function $unwrapBlocks(paragraph: ElementNode): void {
  for (const block of $wrapLooseText(paragraph.getChildren()))
    paragraph.insertBefore(block, false);
  paragraph.remove(true);
}

/** A block ends the line itself, so breaks next to it would add empty ones. */
function $dropBreaksBesideBlocks(text: ElementNode): void {
  for (const child of text.getChildren())
    if ($isElementNode(child)) $dropBreaksBesideBlocks(child);
    else if ($isBlock(child))
      for (const next of [child.getPreviousSibling(), child.getNextSibling()])
        if ($isLineBreakNode(next)) next.remove();
}

/** `$liftImage` splits the text around these, a quote included. */
const liftedTypes = new Set(['image', 'video', 'attachment']);

/** A picture in a list entry or a heading stands between two parts of it. */
function $splitAround(text: ElementNode): void {
  $dropBreaksBesideBlocks(text);
  const place = $createParagraphNode();
  text.insertBefore(place, false);
  const parts = $splitBlock(text);
  for (const part of parts) place.insertBefore(part, false);
  place.remove(true);
  if (!parts.some((part) => part.is(text))) text.remove(true);
}

/** Sets right what Lexical's HTML import cannot know about this editor. */
export function $repairImport(): void {
  const visit = (element: ElementNode) => {
    for (const child of element.getChildren())
      if ($isListNode(child) || $isHeadingNode(child)) $splitAround(child);
      else if ($isElementNode(child)) visit(child);
    const blocks = element.getChildren().filter($isBlock);
    if (blocks.length === 0) return;
    if ($isParagraphNode(element)) $unwrapBlocks(element);
    else if ($isQuoteNode(element) && !element.isShadowRoot()) {
      // Its paragraphs do not count: Lexical makes one for each line.
      const own = blocks.filter((block) => !$isParagraphNode(block));
      const isLifted = own.every(({ __type }) => liftedTypes.has(__type));
      if (own.length > 0 && isLifted) return;
      const content = element.getChildren();
      element
        .setIsShadowRoot(true)
        .clear()
        .append(...$wrapLooseText(content));
      $settleQuote(element);
    }
  };
  visit($getRoot());
}
