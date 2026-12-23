import { expect, test } from 'bun:test';
import {
  $createListItemNode,
  $createListNode,
  type ListType,
} from '@lexical/list';
import { $isTableNode } from '@lexical/table';
import { $createTextNode, $getRoot, $isElementNode } from 'lexical';
import { $allBlocks, $blockAt } from '../src/block-around.ts';
import { deleteBlocks } from '../src/block-edit.ts';
import { selectBlocks } from '../src/block-selection.ts';
import { editorWith, flush, keysOf } from './block-doc.ts';

test('a table is one block, whatever part of it is asked for', () => {
  const editor = editorWith('Above\n<table>\nBelow');
  editor.getEditorState().read(() => {
    const table = $getRoot().getChildAtIndex(1);
    if (!$isTableNode(table)) throw new Error('Missing table');
    const inside = table.getFirstDescendant();
    const parts = [inside, ...(inside?.getParents() ?? [])].slice(0, -1);
    expect(parts.map((part) => part?.getType())).toEqual([
      'paragraph',
      'tablecell',
      'tablerow',
      'table',
    ]);
    for (const part of parts) expect($blockAt(part)?.is(table)).toBe(true);
    expect($allBlocks().map((block) => block.getType())).toEqual([
      'paragraph',
      'table',
      'paragraph',
    ]);
    expect($allBlocks().every($isElementNode)).toBe(true);
  });
});

test('entries of two nested lists that follow no entry are all blocks', () => {
  const editor = editorWith('_');
  editor.update(
    () => {
      const nested = (type: ListType, name: string) =>
        $createListItemNode().append(
          $createListNode(type).append(
            $createListItemNode().append($createTextNode(name))
          )
        );
      const list = $createListNode('bullet').append(
        nested('check', 'One'),
        nested('bullet', 'Two')
      );
      $getRoot().clear().append(list);
    },
    { discrete: true }
  );
  const names = () =>
    editor.read(() => $allBlocks().map((block) => block.getTextContent()));
  expect(names()).toEqual(['One', 'Two']);
  const [first] = keysOf(editor, 'One');
  selectBlocks(editor, [first]);
  deleteBlocks(editor, [first]);
  flush(editor);
  expect(names()).toEqual(['Two']);
});
