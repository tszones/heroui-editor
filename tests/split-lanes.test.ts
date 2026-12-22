import { describe, expect, test } from 'bun:test';
import { $getRoot } from 'lexical';
import { exportMarkdown } from '../src/document-io.ts';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  $splitLanes,
  type RegionLayout,
} from '../src/split-block.ts';
import { editorWith, flush, read, text } from './block-doc.ts';

const columns = (layout: string, ...names: string[]) =>
  [`<${layout}>`, ...names.flatMap((name) => ['  |', `    ${name}`])].join(
    '\n'
  );

const firstNode = (source: string) =>
  editorWith(source).getEditorState().toJSON().root.children[0];

function reopened(source: string): string {
  const saved = JSON.stringify(editorWith(source).getEditorState());
  const editor = editorWith('_');
  editor.setEditorState(editor.parseEditorState(saved));
  flush(editor);
  return read(editor);
}

const lanesOf = (layout: RegionLayout, wanted?: number) => {
  const editor = editorWith('_');
  editor.update(
    () => {
      const block = $createSplitBlockNode(layout);
      if (wanted) block.setLaneCount(wanted);
      $getRoot().clear().append(block);
    },
    { discrete: true }
  );
  return editor.read(() => {
    const block = $getRoot().getFirstChild();
    return $isSplitBlockNode(block) ? $splitLanes(block).length : 0;
  });
};

describe('columns in a saved document', () => {
  test('two to five of them come back', () => {
    for (const layout of ['columns', 'sideBySide'])
      for (const names of ['A B', 'A B C', 'A B C D', 'A B C D E']) {
        const source = columns(layout, ...names.split(' '));
        expect(reopened(source)).toBe(source);
      }
  });

  test('documents with the usual number are written as before', () => {
    expect(firstNode(columns('columns', 'A', 'B', 'C'))).not.toHaveProperty(
      'lanes'
    );
    expect(firstNode(columns('split', 'A', 'B'))).not.toHaveProperty('lanes');
    expect(firstNode(columns('columns', 'A', 'B'))).toHaveProperty('lanes', 2);
  });

  test('missing columns are filled in and the count has limits', () => {
    expect(lanesOf('columns')).toBe(3);
    expect(lanesOf('sideBySide')).toBe(2);
    expect(lanesOf('sideBySide', 4)).toBe(4);
    expect(lanesOf('columns', 12)).toBe(5);
    expect(lanesOf('card', 4)).toBe(2);
  });

  test('Markdown lists them from start to end', () => {
    const editor = editorWith(
      text(`
        Before
        ${columns('sideBySide', 'A', 'B', 'C').split('\n').join('\n        ')}
        After
      `)
    );
    expect(exportMarkdown(editor).split(/\n+/)).toEqual(
      'Before A B C After'.split(' ')
    );
  });
});
