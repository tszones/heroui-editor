import { expect, test } from 'bun:test';
import { type LexicalEditor, REDO_COMMAND, UNDO_COMMAND } from 'lexical';
import { editTable } from '../src/table-edit.ts';
import { type TableAction, tableActions } from '../src/table-operations.ts';
import { createRandom } from './support/random-document.ts';
import {
  type CellSource,
  cellKeys,
  createTableEditor,
  readTable,
  savedTable,
  selectCells,
  tableProblem,
  writeTable,
} from './support/table-kit.ts';

const actions = (Object.keys(tableActions) as TableAction[]).filter(
  (action) => action !== 'deleteTable'
);
/** The document after everything that is still waiting has been applied. */
const snapshot = (editor: LexicalEditor) => {
  editor.read(() => {});
  return JSON.stringify(editor.getEditorState().toJSON());
};

function randomTable(random: ReturnType<typeof createRandom>): CellSource[][] {
  const columns = 1 + random.integer(6);
  return Array.from({ length: 1 + random.integer(6) }, (_, y) =>
    Array.from({ length: columns }, (_, x) =>
      random.chance(0.8) ? `${y}.${x}` : ''
    )
  );
}

const words = (rows: CellSource[][]) =>
  rows
    .flat()
    .flatMap((cell) => cell.replace(/^\d+x\d+:/, '').split('+'))
    .filter(Boolean)
    .sort();

/** Actions that may not lose or repeat any text. */
const keepsText = new Set<TableAction>([
  'above',
  'below',
  'left',
  'right',
  'header',
  'headerColumn',
  'freezeColumn',
  'moveRowUp',
  'moveRowDown',
  'moveColumnLeft',
  'moveColumnRight',
  'sortAscending',
  'sortDescending',
  'merge',
  'split',
]);

function run(seed: number, steps: number) {
  const random = createRandom(seed);
  const editor = createTableEditor();
  const rows = randomTable(random);
  writeTable(editor, rows, {
    headerRow: random.chance(0.5),
    widths: random.chance(0.5)
      ? rows[0].map(() => 60 + random.integer(200))
      : undefined,
  });
  const states = [snapshot(editor)];
  const log: string[] = [JSON.stringify(rows)];
  for (let step = 0; step < steps; step++) {
    const keys = cellKeys(editor);
    if (keys.length === 0) break;
    const cell = random.pick(keys);
    if (random.chance(0.6)) selectCells(editor, cell, random.pick(keys));
    const action = random.chance(0.4)
      ? random.pick(['merge', 'split'] as const)
      : random.pick(actions);
    const before = readTable(editor);
    log.push(`${action} ${keys.indexOf(cell)} ${JSON.stringify(before)}`);
    editTable(editor, cell, action);
    const state = snapshot(editor);
    const table = savedTable(editor);
    const problem = table && tableProblem(table);
    if (problem) throw new Error(`seed ${seed}: ${problem}\n${log.join('\n')}`);
    if (keepsText.has(action))
      expect([seed, action, words(readTable(editor))]).toEqual([
        seed,
        action,
        words(before),
      ]);
    if (state !== states.at(-1)) states.push(state);
  }
  return { editor, states, seed };
}

/** Swapping two empty rows is a step that nobody can see. */
function step(
  editor: LexicalEditor,
  command: typeof UNDO_COMMAND | typeof REDO_COMMAND
): string {
  const before = snapshot(editor);
  for (let tries = 0; tries < 20; tries++) {
    editor.dispatchCommand(command, undefined);
    const after = snapshot(editor);
    if (after !== before) return after;
  }
  return before;
}

/** `TABLE_SEEDS=1000-3000` looks further than the everyday run. */
const [firstSeed, lastSeed] = (process.env.TABLE_SEEDS ?? '1-150')
  .split('-')
  .map(Number);

function check(seed: number): void {
  const { editor, states } = run(seed, 20);
  for (const state of states.slice(0, -1).reverse())
    expect([seed, step(editor, UNDO_COMMAND)]).toEqual([seed, state]);
  for (const state of states.slice(1))
    expect([seed, step(editor, REDO_COMMAND)]).toEqual([seed, state]);
}

test('any twenty steps leave a whole table, and undo returns through each one', () => {
  for (let seed = firstSeed; seed <= lastSeed; seed++) check(seed);
});

test('a wide copy keeps clear of a merged cell that grew beside it', () => {
  check(1018);
});

test('a row whose own cells are all gone goes too', () => {
  const editor = createTableEditor();
  writeTable(editor, [
    ['Item', '2x1:First quarter'],
    ['1x2:East', '120', '130'],
    ['140', '150'],
    ['Total', '2x1:540'],
  ]);
  editTable(editor, cellKeys(editor)[1], 'deleteColumn');
  snapshot(editor);
  expect(readTable(editor)).toEqual([['Item'], ['East'], ['Total']]);
});
