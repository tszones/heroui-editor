import { $isListNode } from '@lexical/list';
import { $isHeadingNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $getEditor,
  $getSelection,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  type ElementNode,
  INSERT_PARAGRAPH_COMMAND,
  KEY_BACKSPACE_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  type RangeSelection,
} from 'lexical';
import { $enterNewBlock } from './block-enter-new.ts';
import { $isAtStart } from './block-frame-keys.ts';
import { $addItemAfter, $isFull, $isUnused } from './block-item-add.ts';
import { $leaveItems, $titleOf } from './block-item-moves.ts';
import { $isBlank, $isItem } from './block-items.ts';
import { definitionOf } from './block-node.ts';
import { $createDefinedBlock } from './block-node-class.tsx';

interface Caret {
  selection: RangeSelection;
  /** The line with the caret and the item or titled block around it. */
  line: LexicalNode;
  frame: ElementNode;
}

const $isTextItem = (node: LexicalNode): node is ElementNode =>
  $isItem(node) && definitionOf(node)?.content === 'text';

function $caret(): Caret | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  let line: LexicalNode = selection.anchor.getNode();
  let frame = line.getParent();
  // An item with one line of text is both.
  while (!$isTextItem(line) && frame && !frame.isShadowRoot()) {
    line = frame;
    frame = line.getParent();
  }
  if ($isTextItem(line)) frame = line;
  if (!frame || !(definitionOf(frame)?.title || $isItem(frame))) return null;
  const end = selection.focus.getNode();
  if (!line.is(end) && !($isElementNode(line) && line.isParentOf(end)))
    return null;
  return { selection, line, frame };
}

/** A heading as a plain paragraph. The caret stays in its text. */
function $asParagraph(heading: ElementNode): ElementNode {
  const paragraph = $createParagraphNode();
  return heading.replace(paragraph, true);
}

/** Enter in a title. The rest of the line, if any, becomes the text below. */
function $leaveTitle({ selection, line, frame }: Caret): void {
  if (!selection.isCollapsed()) selection.removeText();
  if (!$isElementNode(line)) return;
  if (
    $isItem(frame) &&
    !$isFull(frame) &&
    !line.isEmpty() &&
    $isAtStart(selection, line)
  ) {
    const above = definitionOf(frame);
    if (above) frame.insertBefore($createDefinedBlock(above));
    return;
  }
  const below = line.getNextSibling();
  if ($isAtEnd(selection, line)) {
    if ($isParagraphNode(below) && below.isEmpty()) below.select();
    else {
      const paragraph = $createParagraphNode();
      line.insertAfter(paragraph);
      paragraph.select();
    }
    return;
  }
  selection.insertParagraph();
  const rest = line.getNextSibling();
  if ($isHeadingNode(rest)) $asParagraph(rest).selectStart();
}

function $isAtEnd({ anchor }: RangeSelection, line: LexicalNode): boolean {
  let node: LexicalNode | null = anchor.getNode();
  const size = $isElementNode(node)
    ? node.getChildrenSize()
    : node.getTextContentSize();
  if (anchor.offset !== size) return false;
  while (node && !node.is(line)) {
    if (node.getNextSibling()) return false;
    node = node.getParent();
  }
  return true;
}

/** Enter in an item with one line: what follows the caret is the next item. */
function $splitTextItem({ selection, frame }: Caret): void {
  if (!selection.isCollapsed()) selection.removeText();
  if ($isFull(frame)) {
    $addItemAfter(frame);
    return;
  }
  selection.insertParagraph();
  const rest = frame.getNextSibling();
  const definition = definitionOf(frame);
  if (!$isParagraphNode(rest) || !definition) return;
  const next = $createDefinedBlock(definition);
  if (!$isElementNode(next)) return;
  next.append(...rest.getChildren());
  rest.replace(next);
  $enterNewBlock($getEditor(), next);
}

/**
 * Title, text, next item: Enter goes on. On an empty last line it starts the
 * next item, and in an item without anything it leaves the block.
 */
function $onEnter(): boolean {
  const caret = $caret();
  if (!caret) return false;
  const { selection, line, frame } = caret;
  const isItem = $isItem(frame);
  if (isItem && $isUnused(frame)) {
    $leaveItems(frame);
    return true;
  }
  if ($isTextItem(line)) {
    $splitTextItem(caret);
    return true;
  }
  if (line.is($titleOf(frame))) {
    $leaveTitle(caret);
    return true;
  }
  if (!isItem || !selection.isCollapsed()) return false;
  if (!$isParagraphNode(line) || !line.isEmpty() || line.getNextSibling())
    return false;
  line.remove();
  $addItemAfter(frame);
  return true;
}

function $joinTextItem(item: ElementNode): boolean {
  const above = item.getPreviousSibling();
  const first = item.getFirstChild();
  if ($isElementNode(above)) above.append(...item.getChildren());
  else {
    const paragraph = $createParagraphNode().append(...item.getChildren());
    item.getParent()?.insertBefore(paragraph);
    if (!first) paragraph.select();
  }
  item.remove();
  return true;
}

/** Backspace at the start joins an item with the one above, as in a list. */
function $onBackspace(): boolean {
  const caret = $caret();
  if (!caret) return false;
  const { selection, line, frame } = caret;
  if (!$isItem(frame) || !selection.isCollapsed()) return false;
  // A list first turns its item into a paragraph.
  if ($isListNode(line) || (!line.is(frame) && line.getPreviousSibling()))
    return false;
  if (!$isAtStart(selection, line)) return false;
  const above = frame.getPreviousSibling();
  if ($isBlank(frame) && above) {
    above.selectEnd();
    frame.remove();
    return true;
  }
  if ($isTextItem(line)) return $joinTextItem(line);
  const text = $isHeadingNode(line) ? $asParagraph(line) : line;
  if (!$isElementNode(above)) {
    const block = frame.getParent();
    for (const child of frame.getChildren()) block?.insertBefore(child);
  } else if ($isBlank(above)) {
    above.remove();
    return true;
  } else above.append(...frame.getChildren());
  frame.remove();
  if ($isElementNode(text)) text.selectStart();
  return true;
}

/** Keys of blocks with items and of blocks with a title. */
export function registerItemKeys(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerCommand(
      KEY_BACKSPACE_COMMAND,
      (event) => {
        if (!$onBackspace()) return false;
        event.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      INSERT_PARAGRAPH_COMMAND,
      $onEnter,
      COMMAND_PRIORITY_LOW
    )
  );
}
