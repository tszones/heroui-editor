import { describe, expect, test } from 'bun:test';
import {
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
} from 'lexical';
import {
  $moveBlocks,
  convertBlocks,
  deleteBlocks,
  duplicateBlocks,
  editBlocks,
  moveBlocks,
} from '../src/block-edit.ts';
import { $selectBlocks } from '../src/block-selection.ts';
import type { BlockType } from '../src/blocks.ts';
import { insertTable } from '../src/table-insert-command.ts';
import { editorWith, flush, keysOf, read, text, undo } from './block-doc.ts';

type Editor = ReturnType<typeof editorWith>;

/** Applies one change, compares the document, then checks that undo is exact. */
function check(
  before: string,
  names: string[],
  change: (editor: Editor, keys: string[]) => void,
  after: string
) {
  const editor = editorWith(before);
  const original = JSON.stringify(editor.getEditorState().toJSON());
  expect(read(editor)).toBe(text(before));
  change(editor, keysOf(editor, ...names));
  flush(editor);
  expect(read(editor)).toBe(text(after));
  if (text(before) === text(after)) return;
  undo(editor);
  expect(JSON.stringify(editor.getEditorState().toJSON())).toBe(original);
}

const by = (direction: 'up' | 'down') => (editor: Editor, keys: string[]) =>
  moveBlocks(editor, keys, direction);
const to = (type: BlockType) => (editor: Editor, keys: string[]) =>
  convertBlocks(editor, keys, type);
const place =
  (target: string, side: 'before' | 'after' | 'inside', join = false) =>
  (editor: Editor, keys: string[]) => {
    const [key] = keysOf(editor, target);
    editBlocks(editor, keys, (blocks) => {
      const node = $getNodeByKey(key);
      if (node) $moveBlocks(blocks, { target: node, side, join });
    });
  };

describe('moving one step', () => {
  test('past the next block', () => {
    check('A\nB\nC', ['C'], by('up'), 'A\nC\nB');
    check('A\nB\nC', ['A', 'B'], by('down'), 'C\nA\nB');
  });

  test('stops at the edge of the document', () => {
    check('A\nB', ['A'], by('up'), 'A\nB');
    check('- A\n- B', ['B'], by('down'), '- A\n- B');
  });

  test('a list item takes what is nested under it along', () => {
    check('- A\n- B\n  - B1\n- C', ['B'], by('up'), '- B\n  - B1\n- A\n- C');
    check('- A\n- B\n  - B1\n- C', ['A'], by('down'), '- B\n  - B1\n- A\n- C');
  });

  test('a nested item leaves its parent at the edge', () => {
    check(
      '- A\n  - A1\n  - A2\n- B',
      ['A1'],
      by('up'),
      '- A1\n- A\n  - A2\n- B'
    );
    check(
      '- A\n  - A1\n  - A2\n- B',
      ['A2'],
      by('down'),
      '- A\n  - A1\n- A2\n- B'
    );
  });

  test('an item leaves its list, and the rest keeps counting', () => {
    check('P\n1. A\n2. B', ['A'], by('up'), '1. A\nP\n1. B');
    check('1. A\n2. B\nP', ['P'], by('up'), '1. A\nP\n2. B');
    check('1. A\nP\n2. B', ['P'], by('up'), 'P\n1. A\n2. B');
  });

  test('past a whole set of columns, not into it', () => {
    const columns = '<split>\n  |\n    A\n  |\n    B';
    check(`${columns}\nP`, ['P'], by('up'), `P\n${columns}`);
  });

  test('out of a column, a section and a quote', () => {
    check(
      '<split>\n  |\n    A\n    A2\n  |\n    B',
      ['A'],
      by('up'),
      'A\n<split>\n  |\n    A2\n  |\n    B'
    );
    check('<toggle> T\n  A\n  B', ['B'], by('down'), '<toggle> T\n  A\nB');
    check('<toggle> T\n  A', ['A'], by('down'), '<toggle> T\n  _\nA');
    check('>\n  A\n  - B', ['A'], by('up'), 'A\n>\n  - B');
    check('>\n  A\n  B', ['A'], by('up'), 'A\n> B');
  });

  test('keeps the caret in the text', () => {
    const editor = editorWith('Alpha\nBeta');
    const [key] = keysOf(editor, 'Beta');
    putCaret(editor, 'Beta', 2);
    moveBlocks(editor, [key], 'up');
    flush(editor);
    expect(caret(editor)).toEqual(['Beta', 2]);
    undo(editor);
    expect(caret(editor)).toEqual(['Beta', 2]);
  });
});

function putCaret(editor: Editor, name: string, offset: number) {
  editor.update(
    () => {
      const text = $getRoot()
        .getAllTextNodes()
        .find((node) => node.getTextContent() === name);
      text?.select(offset, offset);
    },
    { discrete: true }
  );
}

const caret = (editor: Editor) =>
  editor.getEditorState().read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return null;
    const { anchor } = selection;
    return [anchor.getNode().getTextContent(), anchor.offset];
  });

describe('moving to a place', () => {
  test('into and out of columns', () => {
    check(
      'P\n<split>\n  |\n    A\n  |\n    B',
      ['P'],
      place('B', 'after'),
      '<split>\n  |\n    A\n  |\n    B\n    P'
    );
    check(
      'P\n<split>\n  |\n    A\n  |\n    B',
      ['A'],
      place('P', 'before'),
      'A\nP\n<split>\n  |\n    _\n  |\n    B'
    );
  });

  test('into a section replaces its empty line', () => {
    check(
      'P\n<toggle> T\n  _',
      ['P'],
      place('<toggle>', 'inside'),
      '<toggle> T\n  P'
    );
  });

  test('into a quote keeps the text of the quote', () => {
    check('P\n> Q', ['P'], place('Q', 'inside'), '>\n  Q\n  P');
  });

  test('under a list item', () => {
    check('- A\n- B', ['B'], place('A', 'inside'), '- A\n  - B');
    check(
      '- A\n  - A1\n1. B',
      ['B'],
      place('A', 'inside'),
      '- A\n  - B\n  - A1'
    );
  });

  test('between list items', () => {
    check('P\n- A\n- B', ['P'], place('A', 'after', true), '- A\n- P\n- B');
    check('# H\n- A\n- B', ['H'], place('A', 'after', true), '- A\n# H\n- B');
    check(
      '# H\n1. A\n  1. A1\n  2. A2\n2. B',
      ['H'],
      place('A1', 'after'),
      '1. A\n  1. A1\n# H\n2. A2\n3. B'
    );
  });

  test('never into itself', () => {
    const doc = '<toggle> T\n  A';
    check(doc, ['<toggle>'], place('A', 'after'), doc);
  });
});

describe('deleting', () => {
  test('an item with everything under it', () => {
    check('- A\n  - A1\n- B', ['A'], (e, k) => deleteBlocks(e, k), '- B');
  });

  test('leaves an empty line where nothing else is left', () => {
    check('A\nB', ['A', 'B'], (e, k) => deleteBlocks(e, k), '_');
    check(
      '<toggle> T\n  A',
      ['A'],
      (e, k) => deleteBlocks(e, k),
      '<toggle> T\n  _'
    );
  });

  test('the caret goes into a quote that is plain text again', () => {
    const editor = editorWith('>\n  Quote\n  - Item');
    const [item] = keysOf(editor, 'Item');
    editor.update(() => {
      const node = $getNodeByKey(item);
      if ($isElementNode(node)) $selectBlocks([node]);
    });
    flush(editor);
    deleteBlocks(editor, [item]);
    flush(editor);
    expect(read(editor)).toBe(text('> Quote'));
    editor.read(() => {
      const selection = $getSelection();
      expect($isRangeSelection(selection) && selection.anchor.offset).toBe(5);
    });
  });

  test('puts the caret at the end of the block above', () => {
    const editor = editorWith('Alpha\nBeta\nGamma');
    deleteBlocks(editor, keysOf(editor, 'Beta'));
    flush(editor);
    expect(caret(editor)).toEqual(['Alpha', 5]);
    deleteBlocks(editor, keysOf(editor, 'Alpha'));
    flush(editor);
    expect(caret(editor)).toEqual(['Gamma', 0]);
  });
});

describe('duplicating', () => {
  test('puts the copies below the last block', () => {
    check('A\nB\nC', ['A', 'B'], duplicateBlocks, 'A\nB\nA\nB\nC');
    check(
      '- A\n  - A1\n- B',
      ['A'],
      duplicateBlocks,
      '- A\n  - A1\n- A\n  - A1\n- B'
    );
    check(
      '<hr>\n<table>',
      ['<hr>', '<table>'],
      duplicateBlocks,
      '<hr>\n<table>\n<hr>\n<table>'
    );
    const columns = '<columns>\n  |\n    A\n  |\n    B\n  |\n    - C';
    check(columns, ['<columns>'], duplicateBlocks, `${columns}\n${columns}`);
  });
});

describe('converting', () => {
  test('text blocks into each other', () => {
    check('A', ['A'], to('h2'), '## A');
    check('## A', ['A'], to('paragraph'), 'A');
    check('A\nB', ['A', 'B'], to('bullet'), '- A\n- B');
    check('A', ['A'], to('quote'), '> A');
    check('A\nB', ['A', 'B'], to('code'), '``` A\\nB');
    check('A', ['A'], to('collapsible'), '<toggle> A\n  _');
  });

  test('one item without the rest of its list', () => {
    check('1. A\n2. B\n3. C', ['B'], to('paragraph'), '1. A\nB\n3. C');
    check('- A\n- B\n- C', ['B'], to('number'), '- A\n1. B\n- C');
    check('- A\n  - A1\n- B', ['A'], to('h1'), '# A\n- A1\n- B');
    check('- A\n  - A1\n  - A2', ['A1'], to('number'), '- A\n  1. A1\n  - A2');
  });

  test('a section and a quote with blocks open up', () => {
    check('<toggle> T\n  A\n  - B', ['<toggle>'], to('h1'), '# T\nA\n- B');
    check('<toggle> T\n  _', ['<toggle>'], to('bullet'), '- T');
    check('>\n  A\n  B', ['>'], to('bullet'), '- A\n- B');
    check('>\n  A\n  - B\n  - C', ['>'], to('h1'), '# A\n- B\n- C');
    check('>\n  A\n  - B', ['>'], to('collapsible'), '<toggle> A\n  _\n- B');
    check('>\n  1. A\n  2. B', ['>'], to('bullet'), '- A\n- B');
    check('>\n  <hr>\n  A', ['>'], to('h1'), '<hr>\n# A');
  });

  test('blocks without text stay as they are', () => {
    check(
      'A\n<table>\nB',
      ['A', '<table>', 'B'],
      to('h1'),
      '# A\n<table>\n# B'
    );
  });
});

test('a table goes in although the text got shorter under its dialog', () => {
  const editor = editorWith('Some long text');
  editor.update(() => $getRoot().selectEnd(), { discrete: true });
  const saved = editor.read(() => $getSelection()?.clone());
  editor.update(
    () => {
      const [line] = $getRoot().getAllTextNodes();
      line.setTextContent('Some');
      line.select(0, 0);
    },
    { discrete: true }
  );
  insertTable(editor, 1, 1, saved);
  flush(editor);
  expect(read(editor).split('\n').slice(0, 2)).toEqual(['Some', '<table>']);
});
