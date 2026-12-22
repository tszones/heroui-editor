import { expect, test } from 'bun:test';
import { $isTableNode } from '@lexical/table';
import { $getRoot, $isElementNode } from 'lexical';
import { $allBlocks, $blockAt } from '../src/block-tree.ts';
import { editorWith } from './block-doc.ts';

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
