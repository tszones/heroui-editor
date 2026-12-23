import { expect, mock, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  KEY_DOWN_COMMAND,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { registerSendKey } from '../src/send-key.ts';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  $splitLanes,
  SplitBlockNode,
  SplitLaneNode,
} from '../src/split-block.ts';
import { registerSplitBlock } from '../src/split-block-keys.ts';

/** An open section with the caret in its text. */
function section(): LexicalEditor {
  const editor = createEditor({ nodes: [SplitBlockNode, SplitLaneNode] });
  registerSplitBlock(editor);
  editor.update(
    () => {
      const block = $createSplitBlockNode('collapsible');
      const text = $createTextNode('Inside');
      $splitLanes(block)[1]?.append($createParagraphNode().append(text));
      block.setOpen(true);
      $getRoot().append(block);
      text.selectEnd();
    },
    { discrete: true }
  );
  return editor;
}

const isOpen = (editor: LexicalEditor) =>
  editor.read(() => $getRoot().getChildren().find($isSplitBlockNode)?.isOpen());

/** Lexical asks about any key first, then about Enter. */
function pressModEnter(editor: LexicalEditor) {
  const event = {
    key: 'Enter',
    ctrlKey: true,
    preventDefault: () => {},
  } as KeyboardEvent;
  const isTaken = editor.dispatchCommand(KEY_DOWN_COMMAND, event);
  if (!isTaken) editor.dispatchCommand(KEY_ENTER_COMMAND, event);
}

test('Ctrl+Enter closes the section around the caret', async () => {
  const editor = section();
  pressModEnter(editor);
  await Promise.resolve();
  expect(isOpen(editor)).toBe(false);
});

test('where Ctrl+Enter sends, it sends from inside a section too', async () => {
  const editor = section();
  const send = mock();
  registerSendKey(editor, () => 'mod-enter', send);
  pressModEnter(editor);
  await Promise.resolve();
  expect(send).toHaveBeenCalledTimes(1);
  expect(isOpen(editor)).toBe(true);
});
