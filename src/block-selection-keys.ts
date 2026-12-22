import { $isTableSelection } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $addUpdateTag,
  $getSelection,
  $isDecoratorNode,
  $isRangeSelection,
  $onUpdate,
  $setSelection,
  COMMAND_PRIORITY_BEFORE_EDITOR,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  HISTORY_PUSH_TAG,
  INDENT_CONTENT_COMMAND,
  KEY_DOWN_COMMAND,
  KEY_ESCAPE_COMMAND,
  type LexicalEditor,
  OUTDENT_CONTENT_COMMAND,
  type TextFormatType,
} from 'lexical';
import { $caretIn, $writeBelow } from './block-caret.ts';
import { deleteBlocks } from './block-edit.ts';
import { registerBlockFocus, revealSelected } from './block-focus.ts';
import { $canIndent, indentBlocks } from './block-indent.ts';
import { $paintableText } from './block-paint.ts';
import { $selectionBlocks } from './block-range.ts';
import {
  $isBlockSelection,
  $selectBlocks,
  $selectedBlocks,
} from './block-selection.ts';
import { registerBlockClipboard } from './block-selection-clipboard.ts';
import {
  $extendSelection,
  $selectAllBlocks,
  $stepSelection,
  type BlockStep,
} from './block-walk.ts';
import { isComposingKey } from './ime.ts';
import { leaveText } from './text-frame.ts';

const steps: Record<string, BlockStep> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Home: 'first',
  End: 'last',
};

function readStep(editor: LexicalEditor, event: KeyboardEvent) {
  const step = steps[event.key];
  if (!step || event.altKey) return undefined;
  if (event.metaKey || event.ctrlKey)
    return step === 'up' ? 'first' : step === 'down' ? 'last' : undefined;
  if (step !== 'left' && step !== 'right') return step;
  const root = editor.getRootElement();
  const rtl = root && getComputedStyle(root).direction === 'rtl';
  return (step === 'left') === !rtl ? 'left' : 'right';
}

function $goTo(editor: LexicalEditor, step: BlockStep, extend: boolean) {
  if (!extend) $stepSelection(step);
  else if (step !== 'left' && step !== 'right') $extendSelection(step);
  $onUpdate(() => revealSelected(editor));
}

/** Selected blocks take every key. There is no caret to type at. */
function $onBlockKey(editor: LexicalEditor, event: KeyboardEvent): boolean {
  if (!$isBlockSelection($getSelection())) return false;
  if (!editor.isEditable() || isComposingKey(event)) return false;
  const { key, shiftKey } = event;
  const blocks = $selectedBlocks();
  const keys = blocks.map((block) => block.getKey());
  const step = readStep(editor, event);
  if (step) $goTo(editor, step, shiftKey);
  else if (event.metaKey || event.ctrlKey) {
    if (key.toLowerCase() !== 'a') return false;
    $selectAllBlocks();
  } else if (key === 'Enter') {
    const last = blocks.at(-1);
    // There is no text to go back to in an image or a divider.
    if ($isDecoratorNode(last)) $writeBelow(last);
    else if (last) $caretIn(last, 'end');
  } else if (key === 'Backspace' || key === 'Delete')
    deleteBlocks(editor, keys);
  else if (key === 'Tab') {
    // Other blocks let Tab leave the editor, as in the text.
    if (!$canIndent(blocks)) return false;
    indentBlocks(editor, keys, shiftKey ? 'out' : 'in');
  } else if (key === 'Escape') {
    $setSelection(null);
    // Tab nests a list, so there only the box around the text leads out of it.
    if ($canIndent(blocks)) event.stopPropagation();
    leaveText(editor, keys.at(-1));
    return true;
  } else if (key.length > 1) return false;
  event.preventDefault();
  return true;
}

/** Goes from the text to the blocks around it. */
function $onEscape(editor: LexicalEditor, event: KeyboardEvent): boolean {
  if (!editor.isEditable() || event.isComposing || isComposingKey(event))
    return false;
  const selection = $getSelection();
  if (!selection || $isTableSelection(selection)) return false;
  const blocks = $selectionBlocks();
  if (blocks.length === 0) return false;
  if ($isRangeSelection(selection) && selection.isBackward())
    $selectBlocks(blocks, blocks.at(-1), blocks[0]);
  else $selectBlocks(blocks);
  event.preventDefault();
  // A dialog around the editor closes with the next Escape, not with this one.
  event.stopPropagation();
  return true;
}

function $formatSelected(format: TextFormatType): boolean {
  if (!$isBlockSelection($getSelection())) return false;
  const texts = $paintableText($selectedBlocks());
  const isOn = texts.every((text) => text.hasFormat(format));
  for (const text of texts)
    if (text.hasFormat(format) === isOn) text.toggleFormat(format);
  $addUpdateTag(HISTORY_PUSH_TAG);
  return true;
}

function indentSelected(editor: LexicalEditor, direction: 'in' | 'out') {
  return () => {
    if (!$isBlockSelection($getSelection())) return false;
    const keys = $selectedBlocks().map((block) => block.getKey());
    indentBlocks(editor, keys, direction);
    return true;
  };
}

const selecting = new WeakSet<LexicalEditor>();

/** Tells whether Escape selects the block with the caret. */
export const selectsBlocks = (editor: LexicalEditor) => selecting.has(editor);

/** Escape selects blocks, and the keyboard then works on whole blocks. */
export function registerBlockSelection(editor: LexicalEditor): () => void {
  selecting.add(editor);
  return mergeRegister(
    () => selecting.delete(editor),
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => $onBlockKey(editor, event),
      COMMAND_PRIORITY_HIGH
    ),
    // Open menus and toolbars close first.
    editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      (event) => $onEscape(editor, event),
      COMMAND_PRIORITY_BEFORE_EDITOR
    ),
    editor.registerCommand(
      FORMAT_TEXT_COMMAND,
      $formatSelected,
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      INDENT_CONTENT_COMMAND,
      indentSelected(editor, 'in'),
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      OUTDENT_CONTENT_COMMAND,
      indentSelected(editor, 'out'),
      COMMAND_PRIORITY_LOW
    ),
    registerBlockClipboard(editor),
    registerBlockFocus(editor)
  );
}
