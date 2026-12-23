import { expect, test } from 'bun:test';
import { $createHeadingNode, HeadingNode } from '@lexical/rich-text';
import {
  $createTextNode,
  $getRoot,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import { setAllowedBlocks } from '../src/block-access.ts';
import { registerBlockLimits } from '../src/block-limits-rules.ts';
import { watchEarlyBlocks } from '../src/early-blocks.ts';

const heading = (text: string) =>
  $createHeadingNode('h1').append($createTextNode(text));

const types = (editor: LexicalEditor) =>
  editor.read('latest', () =>
    $getRoot()
      .getChildren()
      .map((node) => node.getType())
  );

const add = (editor: LexicalEditor, text: string) =>
  editor.update(() => $getRoot().append(heading(text)), { discrete: true });

function open(limited: boolean) {
  const editor = createEditor({
    nodes: [HeadingNode],
    onError(error) {
      throw error;
    },
  });
  const saved = createEditor({ nodes: [HeadingNode] });
  add(saved, 'Saved');
  let asked = 0;
  if (limited) setAllowedBlocks(editor, ['bullet']);
  const early = watchEarlyBlocks(editor, () => asked++);
  editor.setEditorState(
    editor.parseEditorState(JSON.stringify(saved.getEditorState()))
  );
  const askedByOpening = asked;
  add(editor, 'Added');
  return { editor, early, askedByOpening, asked: () => asked };
}

test('a block added before the rules arrive becomes text, a saved one stays', async () => {
  const { editor, early, askedByOpening, asked } = open(true);
  expect(askedByOpening).toBe(0);
  expect(asked()).toBeGreaterThan(0);
  expect(types(editor)).toEqual(['heading', 'heading']);
  early.stop();
  registerBlockLimits(editor, early.added);
  await Promise.resolve();
  expect(types(editor)).toEqual(['heading', 'paragraph']);
  add(editor, 'Later');
  expect(types(editor)).toEqual(['heading', 'paragraph', 'paragraph']);
});

test('without limits nothing is remembered or changed', () => {
  const { editor, early, asked } = open(false);
  expect(asked()).toBe(0);
  registerBlockLimits(editor, early.added);
  expect(types(editor)).toEqual(['heading', 'heading']);
});
