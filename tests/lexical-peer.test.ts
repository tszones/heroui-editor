import { expect, test } from 'bun:test';
import { CodeExtension, CodeNode } from '@lexical/code';
import { buildEditorFromExtensions, LexicalBuilder } from '@lexical/extension';
import { DOMImportExtension } from '@lexical/html';
import {
  $isListNode,
  INSERT_UNORDERED_LIST_COMMAND,
  ListExtension,
} from '@lexical/list';
import { RichTextExtension } from '@lexical/rich-text';
import {
  $isTableCellNode,
  INSERT_TABLE_COMMAND,
  TableExtension,
} from '@lexical/table';
import { $descendantsMatching } from '@lexical/utils';
import {
  $createParagraphNode,
  $getRoot,
  $isElementNode,
  type AnyLexicalExtensionArgument,
  configExtension,
  defineExtension,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { herouiEditorExtension } from '../src/editor.tsx';

const build = (...dependencies: AnyLexicalExtensionArgument[]) =>
  buildEditorFromExtensions(
    defineExtension({
      name: 'host',
      dependencies: [herouiEditorExtension, ...dependencies],
      onError(error: Error) {
        throw error;
      },
    })
  );

const types = (editor: LexicalEditor) =>
  editor.read('latest', () =>
    $getRoot()
      .getChildren()
      .map((node) => node.getType())
  );

function start(editor: LexicalEditor) {
  editor.update(
    () => {
      const line = $createParagraphNode();
      $getRoot().clear().append(line);
      line.select();
    },
    { discrete: true }
  );
}

const $cells = () =>
  $descendantsMatching($getRoot().getChildren(), $isTableCellNode);

const run = (editor: LexicalEditor, act: () => void) =>
  editor.update(act, { discrete: true });

test('the editor does not load Lexical’s second HTML importer', () => {
  using editor = build();
  const loaded = LexicalBuilder.maybeFromEditor(editor)?.extensionNameMap;
  const names = [DOMImportExtension, ListExtension, TableExtension]
    .map(({ name }) => name)
    .filter((name) => loaded?.has(name));
  expect(loaded?.size).toBeGreaterThan(5);
  expect(names).toEqual([]);
});

for (const [who, own] of [
  ['our own parts', []],
  [
    'the extensions of the host',
    [RichTextExtension, ListExtension, TableExtension, CodeExtension],
  ],
] as const)
  test(`lists, tables and code work once with ${who}`, () => {
    using editor = build(...own);
    start(editor);
    run(editor, () => {
      editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    });
    expect(types(editor)).toEqual(['list']);
    editor.read('latest', () => {
      const list = $getRoot().getFirstChild();
      expect($isListNode(list) && list.getChildrenSize()).toBe(1);
    });

    start(editor);
    run(editor, () => {
      editor.dispatchCommand(INSERT_TABLE_COMMAND, { columns: '2', rows: '2' });
    });
    expect(types(editor).filter((type) => type === 'table')).toHaveLength(1);
  });

test('a host can configure the table of Lexical', () => {
  using plain = build();
  using single = build(
    configExtension(TableExtension, { hasCellBackgroundColor: false })
  );
  const colors = [plain, single].map((editor) => {
    start(editor);
    run(editor, () => {
      editor.dispatchCommand(INSERT_TABLE_COMMAND, { columns: '2', rows: '2' });
    });
    run(editor, () => {
      $cells()[0].setBackgroundColor('red');
    });
    return editor.read('latest', () => $cells()[0].getBackgroundColor());
  });
  expect(colors).toEqual(['red', null]);
});

test('Enter on the second empty line leaves a code block, without a warning', () => {
  const warned: unknown[] = [];
  const { warn } = console;
  console.warn = (...words) => warned.push(words);
  try {
    using editor = build();
    run(editor, () => {
      const code = new CodeNode('ts');
      $getRoot().clear().append(code);
      code.select();
    });
    const enter = () =>
      run(editor, () => {
        editor.dispatchCommand(KEY_ENTER_COMMAND, null);
      });
    enter();
    enter();
    expect(types(editor)).toEqual(['code']);
    enter();
    expect(types(editor)).toEqual(['code', 'paragraph']);
    editor.read('latest', () => {
      const code = $getRoot().getFirstChild();
      expect($isElementNode(code) && code.getTextContent()).toBe('');
    });
    expect(warned).toEqual([]);
  } finally {
    console.warn = warn;
  }
});
