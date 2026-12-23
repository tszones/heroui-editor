import { expect, test } from 'bun:test';
import { HeadingNode, registerRichText } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  createEditor,
} from 'lexical';
import { setBlockAlignment } from '../src/block-align.ts';
import { toggleInlineFormat } from '../src/block-commands.ts';
import { outdentBlock } from '../src/block-format.ts';
import { setBlockType } from '../src/block-type-command.ts';

const paragraph = (text: string) =>
  $createParagraphNode().append($createTextNode(text));

/** A document nobody has clicked into yet. */
function setup() {
  const editor = createEditor({
    nodes: [HeadingNode],
    onError(error) {
      throw error;
    },
  });
  registerRichText(editor);
  editor.update(
    () => $getRoot().append(paragraph('First'), paragraph('Second')),
    { discrete: true }
  );
  expect(editor.read($getSelection)).toBeNull();
  return editor;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const types = (editor: ReturnType<typeof setup>) =>
  editor.read(() =>
    $getRoot()
      .getChildren()
      .map((node) => node.getType())
  );

test('a block type starts at the first block without a caret', async () => {
  const editor = setup();
  setBlockType(editor, 'h2');
  await settle();
  expect(types(editor)).toEqual(['heading', 'paragraph']);
});

test('bold applies to what is typed next, not to the document', async () => {
  const editor = setup();
  toggleInlineFormat(editor, 'bold');
  await settle();
  editor.read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) throw new Error('no caret');
    expect(selection.hasFormat('bold')).toBeTrue();
    expect(selection.isCollapsed()).toBeTrue();
    expect($getRoot().getAllTextNodes()[0].hasFormat('bold')).toBeFalse();
  });
});

test('an existing selection is left alone, and read-only stays untouched', async () => {
  const editor = setup();
  editor.update(() => $getRoot().selectEnd(), { discrete: true });
  setBlockType(editor, 'h2');
  await settle();
  expect(types(editor)).toEqual(['paragraph', 'heading']);

  const locked = setup();
  locked.setEditable(false);
  setBlockAlignment(locked, 'center');
  setBlockType(locked, 'h2');
  await settle();
  expect(types(locked)).toEqual(['paragraph', 'paragraph']);
  expect(locked.read($getSelection)).toBeNull();
});

test('outdent at the margin still puts the caret back into the text', async () => {
  const editor = setup();
  outdentBlock(editor);
  await settle();
  expect(editor.read($getSelection)).not.toBeNull();
  let updates = 0;
  editor.registerUpdateListener(() => {
    updates += 1;
  });
  outdentBlock(editor);
  await settle();
  expect(updates).toBeGreaterThan(0);
});
