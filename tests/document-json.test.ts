import { expect, mock, spyOn, test } from 'bun:test';
import { $createListItemNode, $createListNode } from '@lexical/list';
import {
  $isTableCellNode,
  $isTableNode,
  type TableCellNode,
} from '@lexical/table';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $getNodeByKey,
  $getRoot,
  type LexicalEditor,
  REDO_COMMAND,
  type SerializedEditorState,
  type SerializedLexicalNode,
  type TextNode,
  UNDO_COMMAND,
} from 'lexical';
import { exportDocument, exportQuickly } from '../src/document-json.ts';
import { registerDocumentChanges } from '../src/editor-changes.ts';
import { editTable } from '../src/table-edit.ts';
import { $setFocusCell } from '../src/table-focus.ts';
import { $readGrid, type TableGrid } from '../src/table-grid.ts';
import { $lookAtGrid } from '../src/table-grid-view.ts';
import { type TableAction, tableActions } from '../src/table-operations.ts';
import { createDocumentEditor } from './support/headless-editor.ts';
import { createRandom, randomDocument } from './support/random-document.ts';
import {
  cellKeys,
  createTableEditor,
  selectCells,
  writeTable,
} from './support/table-kit.ts';

type Json = SerializedLexicalNode & { children?: Json[]; text?: string };

/** What an app may do with the document it is given. */
function scribble(node: Json) {
  for (const child of node.children ?? []) scribble(child);
  if (node.text) node.text = 'scribbled';
  node.children?.reverse().pop();
  Object.assign(node, { added: true });
}

/** Exports twice, as the second time everything can come from the first. */
function expectSame(editor: LexicalEditor, what: string) {
  const state = editor.getEditorState();
  const wanted = JSON.stringify(state.toJSON());
  for (const time of ['first', 'second']) {
    const exported = exportDocument(editor, state);
    if (JSON.stringify(exported) !== wanted)
      throw new Error(`${what}, ${time} export differs`);
    scribble(exported.root as Json);
  }
}

/** The grid that is kept while someone types is the one a new look finds. */
function expectGrid(editor: LexicalEditor, what: string) {
  const outline = ({ cells, ...grid }: Readonly<TableGrid>) =>
    JSON.stringify([
      { ...grid, rows: grid.rows.map((row) => row?.getKey()) },
      cells.map(({ node, ...cell }) => [cell, node?.getKey()]),
    ]);
  editor.read(() => {
    const table = $getRoot().getChildren().find($isTableNode);
    if (table && outline($lookAtGrid(table)) !== outline($readGrid(table)))
      throw new Error(`${what}: another grid`);
  });
}

const rows = Array.from({ length: 8 }, (_, y) => [`a${y}`, `b${y}`, `c${y}`]);
const actions = (Object.keys(tableActions) as TableAction[]).filter(
  (action) => action !== 'deleteTable'
);
type Random = ReturnType<typeof createRandom>;

/** The things that happen to a table, as they reach the document. */
function changes(editor: LexicalEditor, random: Random) {
  const cellKey = () => random.pick(cellKeys(editor));
  const inCell = (run: (cell: TableCellNode, words?: TextNode) => void) => {
    const key = cellKey();
    editor.update(
      () => {
        const cell = $getNodeByKey(key);
        if ($isTableCellNode(cell)) run(cell, cell.getAllTextNodes()[0]);
      },
      { discrete: true }
    );
  };
  const states = [editor.getEditorState()];
  return {
    type: () =>
      inCell((_, words) => words?.setTextContent(`${words.getTextContent()}x`)),
    format: () => inCell((_, words) => words?.toggleFormat('bold')),
    breakLine: () =>
      inCell((_, words) => words?.insertAfter($createLineBreakNode())),
    addLine: () => inCell((cell) => cell.append($createParagraphNode())),
    addList: () =>
      inCell((cell) =>
        cell.append($createListNode('check').append($createListItemNode(true)))
      ),
    single: () => inCell((cell) => $setFocusCell(cell, random.chance(0.5))),
    act: () => {
      selectCells(editor, cellKey(), cellKey());
      editTable(editor, cellKey(), random.pick(actions));
      editor.read(() => {});
    },
    undo: () => editor.dispatchCommand(UNDO_COMMAND, undefined),
    redo: () => editor.dispatchCommand(REDO_COMMAND, undefined),
    // As a key does it: the command runs while an update is under way.
    typeAndUndo: () =>
      inCell((_, words) => {
        words?.setTextContent('before undo');
        editor.dispatchCommand(UNDO_COMMAND, undefined);
      }),
    remember: () => states.push(editor.getEditorState()),
    goBack: () => editor.setEditorState(random.pick(states)),
    reload: () =>
      editor.setEditorState(
        editor.parseEditorState(JSON.stringify(editor.getEditorState()))
      ),
  };
}

test('a table is exported as a whole new export would, after any change', () => {
  const used = new Set<string>();
  for (let seed = 1; seed <= 12; seed++) {
    const random = createRandom(seed);
    const editor = createTableEditor();
    writeTable(editor, rows, { headerRow: true });
    expectSame(editor, `seed ${seed}`);
    const change = Object.entries(changes(editor, random));
    for (let step = 0; step < 60 && cellKeys(editor).length > 0; step++) {
      const [name, run] = random.pick(change);
      run();
      used.add(name);
      expectSame(editor, `seed ${seed}, step ${step}, ${name}`);
      expectGrid(editor, `seed ${seed}, step ${step}, ${name}`);
    }
  }
  expect(used.size).toBe(13);
});

test('every kind of block is exported as before', () => {
  const editor = createDocumentEditor();
  for (let seed = 1; seed <= 60; seed++) {
    const document = JSON.stringify(randomDocument(seed));
    editor.setEditorState(editor.parseEditorState(document));
    expectSame(editor, `document ${seed}`);
  }
});

test('onChange takes the short way once the table has brought its part', () => {
  const editor = createTableEditor();
  writeTable(editor, rows);
  const onChange = mock(
    (..._args: [SerializedEditorState, ...unknown[]]) => {}
  );
  registerDocumentChanges(editor, () => onChange);
  const stop = exportQuickly(editor);
  const full = spyOn(Object.getPrototypeOf(editor.getEditorState()), 'toJSON');
  writeTable(editor, [['new']]);
  expect(full).not.toHaveBeenCalled();
  stop();
  writeTable(editor, [['newer']]);
  expect(full).toHaveBeenCalledTimes(1);
  full.mockRestore();
  expect(onChange.mock.calls[1][0]).toEqual(editor.getEditorState().toJSON());
});
