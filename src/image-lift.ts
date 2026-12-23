import { $isListNode } from '@lexical/list';
import {
  $getNodeByKey,
  $getSelection,
  $isLineBreakNode,
  $isRangeSelection,
  $isRootOrShadowRoot,
  $setSelection,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import { $holdsText, $splitBlock } from './block-separate.ts';

/** The outermost list, quote, heading or paragraph around an image. */
function $textAround(image: LexicalNode): ElementNode | null {
  let text: ElementNode | null = null;
  let parent = image.getParent();
  // A mark of a comment or a suggestion goes with what it marks.
  if (parent?.isInline()) return null;
  while (parent && !$isRootOrShadowRoot(parent)) {
    if (!$holdsText(parent) && !$isListNode(parent)) break;
    text = parent;
    parent = parent.getParent();
  }
  return text;
}

/**
 * An image, video, file or block without text is a block, but HTML allows it
 * inside text, and Lexical wraps every one in a table cell from the web in a
 * paragraph. There it could not be selected, and Markdown would lose it, so
 * the text is split around it.
 */
export function $liftImage(image: LexicalNode): void {
  const text = $textAround(image);
  if (!text) return;
  // The image ends the line itself, so breaks next to it would add empty ones.
  for (const next of [image.getPreviousSibling(), image.getNextSibling()])
    if ($isLineBreakNode(next)) next.remove();
  const selection = $getSelection()?.clone();
  // Splitting may empty the text or put it behind the image.
  const place = text.getNextSibling();
  const parent = text.getParentOrThrow();
  const pieces = $splitBlock(text);
  if (!pieces.includes(text)) text.remove(true);
  if (place) for (const piece of pieces) place.insertBefore(piece);
  else parent.append(...pieces);
  if (!$isRangeSelection(selection)) return;
  const { anchor, focus } = selection;
  if ([anchor, focus].every(({ key }) => $getNodeByKey(key)?.isAttached()))
    $setSelection(selection);
}
