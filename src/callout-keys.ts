import { $isListItemNode, $isListNode } from '@lexical/list';
import {
  $createParagraphNode,
  $getNodeByKey,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  defineExtension,
  HISTORY_PUSH_TAG,
  INSERT_PARAGRAPH_COMMAND,
  KEY_BACKSPACE_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  type NodeKey,
  type RangeSelection,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { $isCalloutNode, CalloutNode } from './callout-node.ts';
import type { CalloutTone } from './callout-tones.ts';

/** The caret with the block and the callout it is in. */
function $caretBlock(selection: RangeSelection) {
  let block: LexicalNode = selection.anchor.getNode();
  while (block.getParent() && !$isCalloutNode(block.getParent())) {
    const parent: LexicalNode | null = block.getParent();
    if (!parent) return null;
    block = parent;
  }
  const callout = block.getParent();
  return $isCalloutNode(callout) ? { block, callout } : null;
}

/** Replaces a callout with the blocks inside it. */
function $unwrap(callout: CalloutNode) {
  for (const child of callout.getChildren()) callout.insertBefore(child);
  callout.remove();
}

function $isAtStart(selection: RangeSelection, block: LexicalNode): boolean {
  if (selection.anchor.offset !== 0) return false;
  let node: LexicalNode | null = selection.anchor.getNode();
  while (node && !node.is(block)) {
    if (node.getPreviousSibling()) return false;
    node = node.getParent();
  }
  return true;
}

/** Backspace at the start takes the frame away and keeps the text. */
function $onBackspace(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const found = $caretBlock(selection);
  // A list first turns its item into a paragraph.
  if (!found || $isListNode(found.block) || found.block.getPreviousSibling())
    return false;
  if (!$isAtStart(selection, found.block)) return false;
  $unwrap(found.callout);
  return true;
}

/** Enter on an empty last line leaves the callout. */
function $onEnter(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const found = $caretBlock(selection);
  if (!found) return false;
  const { block, callout } = found;
  if (!$isParagraphNode(block) || !block.isEmpty()) return false;
  if (block.getNextSibling()) return false;
  if (!block.getPreviousSibling()) $unwrap(callout);
  else {
    callout.insertAfter(block);
    block.selectStart();
  }
  return true;
}

/** A callout always holds blocks: loose text gets a paragraph around it. */
function $normalize(callout: CalloutNode) {
  if (callout.isEmpty()) {
    callout.append($createParagraphNode());
    return;
  }
  let line = null;
  for (const child of callout.getChildren()) {
    const isBlock =
      ($isElementNode(child) || $isDecoratorNode(child)) && !child.isInline();
    if (isBlock && !$isListItemNode(child)) {
      line = null;
      continue;
    }
    if (!line) {
      line = $createParagraphNode();
      child.insertBefore(line);
    }
    line.append(child);
  }
}

export function registerCallout(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(CalloutNode, $normalize),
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

export const calloutExtension = defineExtension({
  name: '@heroui-editor/callout',
  nodes: [CalloutNode],
  register: registerCallout,
});

/** Changes the tone or the icon. An empty icon follows the tone again. */
export function setCallout(
  editor: LexicalEditor,
  key: NodeKey,
  { tone, icon }: { tone?: CalloutTone; icon?: string }
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const callout = $getNodeByKey(key);
      if (!$isCalloutNode(callout)) return;
      if (tone !== undefined && tone !== callout.getTone())
        callout.setTone(tone);
      if (icon !== undefined && icon !== callout.getIcon())
        callout.setIcon(icon);
    },
    { tag: [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG] }
  );
}
