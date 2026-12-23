import { describe, expect, test } from 'bun:test';
import { $getSelection, $isRangeSelection, type LexicalEditor } from 'lexical';
import {
  deleteBlocks,
  duplicateBlocks,
  moveBlocks,
  paintBlocks,
} from '../src/block-edit.ts';
import { indentBlocks } from '../src/block-indent.ts';
import { $paintableText } from '../src/block-paint.ts';
import { $blockRuns } from '../src/block-runs.ts';
import {
  $selectUpTo,
  getBlockSelection,
  selectBlocks,
} from '../src/block-selection.ts';
import { $blocksByKey } from '../src/block-tree.ts';
import { setBlockType } from '../src/block-type-command.ts';
import {
  $extendSelection,
  $selectAllBlocks,
  $stepSelection,
} from '../src/block-walk.ts';
import { $isBlockSelection, $selectedBlocks } from '../src/selected-blocks.ts';
import { readSelectionState } from '../src/use-selection-state.ts';
import { editorWith, flush, keysOf, read, text, undo } from './block-doc.ts';

const page = `
  # Title
  One
  - a
    - b
  - c
  <columns>
    |
      Left
      Low
    |
      Middle
    |
      Right
  <toggle> More
    Inside
  End
`;

/** First words of the selected blocks. */
const selected = (editor: LexicalEditor) =>
  editor
    .getEditorState()
    .read(() =>
      $selectedBlocks().map(
        (block) => block.getTextContent().split('\n')[0] || block.getType()
      )
    );

const select = (editor: LexicalEditor, ...names: string[]) => {
  selectBlocks(editor, keysOf(editor, ...names));
  flush(editor);
};

const run = (editor: LexicalEditor, change: () => void) =>
  editor.update(change, { discrete: true });

describe('walking with the arrow keys', () => {
  test('down visits every visible block in reading order', () => {
    const editor = editorWith(page);
    select(editor, 'Title');
    const visited: string[] = [];
    for (let step = 0; step < 12; step += 1) {
      run(editor, () => $stepSelection('down'));
      visited.push(selected(editor)[0]);
    }
    expect(visited).toEqual([
      'One',
      'a',
      'b',
      'c',
      'Left',
      'Left',
      'Low',
      'Middle',
      'Right',
      'More',
      'Inside',
      'End',
    ]);
    // The end of the document keeps the last block.
    run(editor, () => $stepSelection('down'));
    expect(selected(editor)).toEqual(['End']);
  });

  test('left and right change the column', () => {
    const editor = editorWith(page);
    select(editor, 'Low');
    run(editor, () => $stepSelection('right'));
    expect(selected(editor)).toEqual(['Middle']);
    run(editor, () => $stepSelection('right'));
    expect(selected(editor)).toEqual(['Right']);
    run(editor, () => $stepSelection('left'));
    expect(selected(editor)).toEqual(['Middle']);
    // Outside columns they go up and down.
    select(editor, 'One');
    run(editor, () => $stepSelection('right'));
    expect(selected(editor)).toEqual(['a']);
  });

  test('a step from several blocks starts at the side it goes to', () => {
    const editor = editorWith(page);
    select(editor, 'One', 'a');
    run(editor, () => $stepSelection('up'));
    expect(selected(editor)).toEqual(['Title']);
    select(editor, 'Title', 'One');
    run(editor, () => $stepSelection('down'));
    expect(selected(editor)).toEqual(['a']);
  });
});

describe('selecting several blocks', () => {
  test('Shift grows and shrinks from where it started', () => {
    const editor = editorWith(page);
    select(editor, 'One');
    run(editor, () => $extendSelection('down'));
    run(editor, () => $extendSelection('down'));
    expect(selected(editor)).toEqual(['One', 'a', 'c']);
    for (let step = 0; step < 3; step += 1)
      run(editor, () => $extendSelection('up'));
    expect(selected(editor)).toEqual(['Title', 'One']);
  });

  test('past the edge of a column the whole set is selected', () => {
    const editor = editorWith(page);
    select(editor, 'Left');
    run(editor, () => $extendSelection('down'));
    expect(selected(editor)).toEqual(['Left', 'Low']);
    run(editor, () => $extendSelection('down'));
    expect(getBlockSelection(editor)).toEqual(keysOf(editor, '<columns>'));
    run(editor, () => $extendSelection('up'));
    expect(getBlockSelection(editor)).toEqual(keysOf(editor, 'c', '<columns>'));
  });

  test('a click with Shift selects up to that block', () => {
    const editor = editorWith(page);
    select(editor, 'End');
    run(editor, () => {
      const [head] = $blocksByKey(keysOf(editor, 'Inside'));
      $selectUpTo(head);
    });
    expect(selected(editor)).toEqual(['More', 'End']);
  });

  test('all blocks, and the neighbors among them', () => {
    const editor = editorWith(page);
    select(editor, 'One');
    run(editor, () => $selectAllBlocks());
    expect(selected(editor)).toEqual([
      'Title',
      'One',
      'a',
      'c',
      'Left',
      'More',
      'End',
    ]);
    const runs = (...names: string[]) =>
      editor
        .getEditorState()
        .read(() => $blockRuns($blocksByKey(keysOf(editor, ...names))).length);
    expect(runs('Title', 'One', 'a', 'c')).toBe(1);
    expect(runs('Title', 'a', 'c')).toBe(2);
    expect(runs('One', 'Left', 'Low')).toBe(2);
  });
});

const three = `
  # Title
  One
  - Two
  > Three
  Four
`;

const changes: [string, (editor: LexicalEditor) => void, string][] = [
  [
    'delete',
    (editor) => deleteBlocks(editor, getBlockSelection(editor)),
    `
      # Title
      Four
    `,
  ],
  [
    'duplicate',
    (editor) => duplicateBlocks(editor, getBlockSelection(editor)),
    `
      # Title
      One
      - Two
      > Three
      One
      - Two
      > Three
      Four
    `,
  ],
  [
    'convert',
    (editor) => setBlockType(editor, 'check'),
    `
      # Title
      [ ] One
      [ ] Two
      [ ] Three
      Four
    `,
  ],
  [
    'move',
    (editor) => moveBlocks(editor, getBlockSelection(editor), 'down'),
    `
      # Title
      Four
      One
      - Two
      > Three
    `,
  ],
  [
    'color',
    (editor) =>
      paintBlocks(editor, getBlockSelection(editor), { color: 'red' }),
    three,
  ],
];

describe('one change to several blocks', () => {
  test('each is one step to undo, back to the same document', () => {
    const editor = editorWith(three);
    select(editor, 'One', 'Two', 'Three');
    const states = [JSON.stringify(editor.getEditorState())];
    for (const [name, change, expected] of changes.slice(1)) {
      change(editor);
      flush(editor);
      if (name === 'duplicate') expect(read(editor)).toBe(text(expected));
      // The result stays selected, so the next change can follow.
      expect(getBlockSelection(editor)).toHaveLength(3);
      states.push(JSON.stringify(editor.getEditorState()));
    }
    deleteBlocks(editor, getBlockSelection(editor));
    flush(editor);
    while (states.length) {
      undo(editor);
      expect(JSON.stringify(editor.getEditorState())).toBe(states.pop() ?? '');
      expect(getBlockSelection(editor)).toHaveLength(3);
    }
  });

  for (const [name, change, expected] of changes)
    test(`${name} and undo`, () => {
      const editor = editorWith(three);
      const before = JSON.stringify(editor.getEditorState());
      select(editor, 'One', 'Two', 'Three');
      change(editor);
      flush(editor);
      expect(read(editor)).toBe(text(expected));
      undo(editor);
      expect(JSON.stringify(editor.getEditorState())).toBe(before);
      expect(selected(editor)).toEqual(['One', 'Two', 'Three']);
    });
});

describe('after a change to several blocks', () => {
  test('an upward selection goes on in the same direction', () => {
    const editor = editorWith(three);
    select(editor, 'Four');
    run(editor, () => $extendSelection('up'));
    moveBlocks(editor, getBlockSelection(editor), 'up');
    flush(editor);
    run(editor, () => $extendSelection('up'));
    expect(selected(editor)).toEqual(['One', 'Three', 'Four']);
  });

  test('deleting leaves a caret in the text', () => {
    const editor = editorWith(three);
    select(editor, 'One', 'Two');
    deleteBlocks(editor, getBlockSelection(editor));
    flush(editor);
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      expect($isBlockSelection(selection)).toBe(false);
      if (!$isRangeSelection(selection)) throw new Error('No caret');
      expect(selection.anchor.getNode().getTextContent()).toBe('Title');
      expect(selection.anchor.offset).toBe(5);
    });
  });
});

describe('nesting list items', () => {
  test('in under the item above, with its own items, and out again', () => {
    const editor = editorWith(`
      - a
        - b
      - c
        - d
      - e
    `);
    const before = read(editor);
    select(editor, 'c', 'e');
    indentBlocks(editor, getBlockSelection(editor), 'in');
    flush(editor);
    expect(read(editor)).toBe(
      text(`
        - a
          - b
          - c
            - d
          - e
      `)
    );
    indentBlocks(editor, getBlockSelection(editor), 'out');
    flush(editor);
    expect(read(editor)).toBe(before);
    expect(selected(editor)).toEqual(['c', 'e']);
  });

  test('the first item and other blocks stay', () => {
    const editor = editorWith(`
      One
      - a
      - b
    `);
    const before = read(editor);
    for (const names of [['a'], ['One'], ['One', 'a']]) {
      indentBlocks(editor, keysOf(editor, ...names), 'in');
      flush(editor);
      expect(read(editor)).toBe(before);
    }
  });
});

test('a format counts as on once all text of the selected blocks has it', () => {
  const editor = editorWith(page);
  const italic = (...names: string[]) => {
    select(editor, ...names);
    return editor.getEditorState().read(() => readSelectionState().italic);
  };
  expect(italic('One')).toBe(false);
  editor.update(() => {
    const texts = $paintableText($blocksByKey(keysOf(editor, 'One')));
    for (const node of texts) node.toggleFormat('italic');
  });
  flush(editor);
  expect(italic('One')).toBe(true);
  expect(italic('One', 'End')).toBe(false);
});
