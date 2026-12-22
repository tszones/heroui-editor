import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $isDecoratorNode,
  $isElementNode,
  $removeSlot,
  $setSlot,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import { $readBlockLook, $writeBlockLook } from './block-style-state.ts';
import type { ImageNode } from './image-node.tsx';
import { $getCaption, captionSlot } from './image-query.ts';

export function $ensureCaption(image: ImageNode): ElementNode {
  const current = $getCaption(image);
  if (current) return current;
  const caption = $createParagraphNode();
  $setSlot(image, captionSlot, caption);
  return caption;
}

export function $removeCaption(image: ImageNode): void {
  if ($getCaption(image)) $removeSlot(image, captionSlot);
}

/** An inline equation has no text, so look for decorators as well. */
export function $isBlankCaption(caption: ElementNode): boolean {
  if (caption.getTextContent().trim() !== '') return false;
  const hasDecorator = (node: LexicalNode): boolean =>
    $isDecoratorNode(node) ||
    ($isElementNode(node) && node.getChildren().some(hasDecorator));
  return !hasDecorator(caption);
}

/** The caption, unless the writer left it empty. */
export function $filledCaption(image: ImageNode): ElementNode | null {
  const caption = $getCaption(image);
  return caption && !$isBlankCaption(caption) ? caption : null;
}

/** A caption is one line of text: blocks become lines, block media is left out. */
export function $inlineContent(nodes: readonly LexicalNode[]): LexicalNode[] {
  const inline: LexicalNode[] = [];
  for (const node of nodes) {
    if ($isElementNode(node) && !node.isInline()) {
      const content = $inlineContent(node.getChildren());
      if (inline.length && content.length) inline.push($createLineBreakNode());
      inline.push(...content);
    } else if (!$isDecoratorNode(node) || node.isInline()) inline.push(node);
  }
  return inline;
}

export function $setCaptionContent(
  image: ImageNode,
  nodes: readonly LexicalNode[]
): void {
  const content = $inlineContent(nodes);
  if (content.length)
    $ensureCaption(image)
      .clear()
      .append(...content);
}

/**
 * The image styles of 0.3.0 kept a caption as plain text beside the node. It
 * becomes the caption under the picture, so there is only one.
 */
export function $adoptPlainCaption(image: ImageNode): void {
  const { caption } = $readBlockLook(image);
  if (!caption) return;
  if (!$getCaption(image))
    $setCaptionContent(image, [$createTextNode(caption)]);
  $writeBlockLook(image, { caption: '' });
}
