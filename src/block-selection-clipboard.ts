import { mergeRegister } from '@lexical/utils';
import {
  $isElementNode,
  COMMAND_PRIORITY_HIGH,
  COPY_COMMAND,
  CUT_COMMAND,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  PASTE_COMMAND,
  PASTE_TAG,
} from 'lexical';
import { $writeBelow } from './block-caret.ts';
import { readBlockClipboard, writeClipboard } from './block-clipboard.ts';
import { deleteBlocks } from './block-edit.ts';
import { $selectionBlocks } from './block-runs.ts';
import { $selectBlocks } from './block-selection.ts';
import { $isBlockSelection, $selectedBlocks } from './selected-blocks.ts';

type CopyEvent = ClipboardEvent | KeyboardEvent | InputEvent | null;

function $copySelected(editor: LexicalEditor, event: CopyEvent, cut: boolean) {
  const keys = $selectedBlocks().map((block) => block.getKey());
  const document = editor.getRootElement()?.ownerDocument;
  if (keys.length === 0 || !document) return false;
  const formats = readBlockClipboard(editor, keys);
  event?.preventDefault();
  if (event && 'clipboardData' in event && event.clipboardData)
    for (const [type, value] of Object.entries(formats))
      event.clipboardData.setData(type, value);
  else if (!writeClipboard(document, formats)) return true;
  if (!cut) return true;
  deleteBlocks(editor, keys);
  // The block above stays selected, so pasting puts the blocks back.
  editor.update(() => $selectBlocks($selectionBlocks()));
  return true;
}

/** Pastes into a new line below the selected blocks, which stay as they are. */
function pasteBelow(editor: LexicalEditor, event: ClipboardEvent): void {
  editor.update(
    () => {
      const blocks = $selectedBlocks();
      const last = blocks.at(-1);
      if (!last) return;
      const line = $writeBelow(last);
      editor.dispatchCommand(PASTE_COMMAND, event);
      // A file arrives later and needs its place.
      if (event.clipboardData?.files.length) return;
      if (!line.isAttached() || !$isElementNode(line) || !line.isEmpty())
        return;
      if (line.isSelected()) {
        line.remove(true);
        $selectBlocks(blocks);
      }
    },
    { tag: [HISTORY_PUSH_TAG, PASTE_TAG] }
  );
}

/** Copy, cut and paste for whole blocks. */
export function registerBlockClipboard(editor: LexicalEditor): () => void {
  const onPaste = (event: ClipboardEvent) => {
    const root = editor.getRootElement();
    if (!root || root.ownerDocument.activeElement !== root) return;
    if (!editor.isEditable()) return;
    if (!$isBlockSelection(editor.getEditorState()._selection)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    pasteBelow(editor, event);
  };
  const options = { capture: true };
  return mergeRegister(
    editor.registerCommand(
      COPY_COMMAND,
      (event) => $copySelected(editor, event, false),
      COMMAND_PRIORITY_HIGH
    ),
    editor.registerCommand(
      CUT_COMMAND,
      (event) => editor.isEditable() && $copySelected(editor, event, true),
      COMMAND_PRIORITY_HIGH
    ),
    // Without a caret, browsers send the event to the page instead.
    editor.registerRootListener((root, previous) => {
      previous?.ownerDocument.removeEventListener('paste', onPaste, options);
      root?.ownerDocument.addEventListener('paste', onPaste, options);
    })
  );
}
