import {
  $getNearestNodeFromDOMNode,
  $getSelection,
  $isBlockElementNode,
  $isRangeSelection,
  BEFORE_INPUT_COMMAND,
  COMMAND_PRIORITY_LOW,
  DELETE_CHARACTER_COMMAND,
  IS_IOS,
  type LexicalEditor,
} from 'lexical';

function $blockAt(place: Node) {
  const node = $getNearestNodeFromDOMNode(place);
  if (!node) return null;
  return [node, ...node.getParents()].find($isBlockElementNode) ?? null;
}

/** True when the key joins two blocks and not two letters. */
function $joinsBlocks(event: InputEvent): boolean {
  const [range] = event.getTargetRanges();
  if (!range || range.collapsed) return false;
  const start = $blockAt(range.startContainer);
  return start !== null && !start.is($blockAt(range.endContainer));
}

/**
 * On iOS Lexical removes selected text without the clean-up it does elsewhere,
 * so select all and delete leaves an empty heading or list item behind. Selected
 * text takes the same path as on a computer. So does joining two blocks: iOS
 * passes a range that skips the text of a closed section, and all of it would be
 * deleted. Nothing changes at a caret within a block: the Korean ten-key
 * keyboard relies on the range iOS passes along there.
 */
export function registerIosDelete(editor: LexicalEditor): () => void {
  if (!IS_IOS) return () => {};
  return editor.registerCommand(
    BEFORE_INPUT_COMMAND,
    (event) => {
      if (event.inputType !== 'deleteContentBackward') return false;
      if (editor.isComposing()) return false;
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return false;
      if (selection.isCollapsed() && !$joinsBlocks(event)) return false;
      event.preventDefault();
      return editor.dispatchCommand(DELETE_CHARACTER_COMMAND, true);
    },
    COMMAND_PRIORITY_LOW
  );
}
