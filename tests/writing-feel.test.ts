import { describe, expect, test } from 'bun:test';
import { type ElementTransformer, ORDERED_LIST } from '@lexical/markdown';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  INSERT_PARAGRAPH_COMMAND,
  KEY_ARROW_DOWN_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalCommand,
  type LexicalEditor,
  UNDO_COMMAND,
} from 'lexical';
import { $insertBlock } from '../src/block-split.ts';
import { registerCodeExit } from '../src/code-exit.ts';
import {
  getEditorControlSnapshot,
  subscribeEditorControls,
} from '../src/editor-control-store.ts';
import {
  insertHorizontalRule,
  registerHorizontalRule,
} from '../src/horizontal-rule.ts';
import { $insertDivider } from '../src/horizontal-rule-insert.ts';
import { $createImageNode } from '../src/image-node.tsx';
import { registerListNumbering } from '../src/list-numbering.ts';
import { typingRules } from '../src/markdown-limits.ts';
import { $insertNodesAt } from '../src/paste-insert.ts';
import { $createPullQuoteNode } from '../src/pull-quote-node.ts';
import { registerTableTab } from '../src/table-tab.ts';
import { registerUndoState } from '../src/undo-state.ts';
import { editorWith, flush, read, undo } from './block-doc.ts';
import {
  cellKeys,
  createTableEditor,
  readTable,
  selectCells,
  writeTable,
} from './support/table-kit.ts';

/** What five people stumbled over while writing a long document. */

const update = (editor: LexicalEditor, $change: () => void) =>
  editor.update($change, { discrete: true });

/** Puts the caret behind the first `text` of the document, or inside it. */
function caret(editor: LexicalEditor, content: string, offset?: number) {
  update(editor, () => {
    const node = $getRoot()
      .getAllTextNodes()
      .find((found) => found.getTextContent() === content);
    if (!node) throw new Error(`no text ${content}`);
    const at = offset ?? content.length;
    node.select(at, at);
  });
}

function key(
  editor: LexicalEditor,
  command: LexicalCommand<KeyboardEvent>,
  init: Partial<KeyboardEvent> = {}
) {
  const event = { preventDefault() {}, ...init } as KeyboardEvent;
  const done = editor.dispatchCommand(command, event);
  flush(editor);
  return done;
}

const enter = (editor: LexicalEditor) => {
  editor.dispatchCommand(INSERT_PARAGRAPH_COMMAND, undefined);
  flush(editor);
};

const type = (editor: LexicalEditor, value: string) =>
  update(editor, () => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) selection.insertText(value);
  });

describe('numbered steps', () => {
  const open = (source: string) => {
    const editor = editorWith(source);
    registerListNumbering(editor);
    return editor;
  };
  const picture = () => $createImageNode({ src: '/a.png', altText: 'A' });

  test('go on counting below a picture, and follow later steps', () => {
    const editor = open('1. One\n2. Two\n3. Three');
    caret(editor, 'Two');
    update(editor, () => $insertBlock(picture()));
    expect(read(editor)).toBe('1. One\n2. Two\n<image> A\n3. Three');
    caret(editor, 'One');
    enter(editor);
    type(editor, 'New');
    expect(read(editor)).toBe('1. One\n2. New\n3. Two\n<image> A\n4. Three');
    undo(editor);
  });

  test('a picture below the last step starts no new list', () => {
    const editor = open('1. One\n2. Two\n\nText');
    caret(editor, 'Two');
    update(editor, () => $insertBlock(picture()));
    expect(read(editor)).toBe('1. One\n2. Two\n<image> A\nText');
  });

  const countingRuleOf = (editor: LexicalEditor) =>
    typingRules(editor, [ORDERED_LIST])[0] as ElementTransformer;
  const typed = (editor: LexicalEditor, number: number) =>
    update(editor, () => {
      const line = $getRoot().getLastChildOrThrow();
      if (!$isElementNode(line)) throw new Error('no line');
      const rule = countingRuleOf(editor);
      const match = `${number}. `.match(rule.regExp);
      if (match) rule.replace(line, line.getChildren(), match, false);
    });

  test('a typed number that comes next follows the steps above', () => {
    const editor = open('1. One\n2. Two\n``` code\nThree');
    typed(editor, 3);
    expect(read(editor)).toBe('1. One\n2. Two\n``` code\n3. Three');
    caret(editor, 'One');
    enter(editor);
    type(editor, 'New');
    expect(read(editor)).toBe('1. One\n2. New\n3. Two\n``` code\n4. Three');
  });

  test('any other typed number stays as typed', () => {
    const editor = open('1. One\n2. Two\n``` code\nThree');
    typed(editor, 7);
    caret(editor, 'One');
    enter(editor);
    type(editor, 'New');
    expect(read(editor)).toEndWith('7. Three');
  });
});

describe('Tab in the last cell of a table', () => {
  const open = (at: number) => {
    const editor = createTableEditor();
    registerTableTab(editor);
    writeTable(editor, [
      ['A', 'B'],
      ['C', 'D'],
    ]);
    update(editor, () => {
      const table = $getRoot().getChildAtIndex(1);
      const cells = $isElementNode(table)
        ? table
            .getChildren()
            .flatMap((row) => ($isElementNode(row) ? row.getChildren() : []))
        : [];
      cells[at].selectEnd();
    });
    return editor;
  };

  test('adds a row and goes to its first cell', () => {
    const editor = open(3);
    expect(key(editor, KEY_TAB_COMMAND)).toBe(true);
    type(editor, 'E');
    expect(readTable(editor)).toEqual([
      ['A', 'B'],
      ['C', 'D'],
      ['E', ''],
    ]);
  });

  test('comes back as one step', () => {
    const editor = open(3);
    key(editor, KEY_TAB_COMMAND);
    undo(editor);
    expect(readTable(editor)).toHaveLength(2);
  });

  test('leaves other cells, Shift+Tab and read-only tables alone', () => {
    key(open(3), KEY_TAB_COMMAND, { shiftKey: true });
    const middle = open(1);
    key(middle, KEY_TAB_COMMAND);
    expect(readTable(middle)).toHaveLength(2);
    const locked = open(3);
    locked.setEditable(false);
    key(locked, KEY_TAB_COMMAND);
    expect(readTable(locked)).toHaveLength(2);
    const several = open(3);
    const cells = cellKeys(several);
    selectCells(several, cells[2], cells[3]);
    key(several, KEY_TAB_COMMAND);
    expect(readTable(several)).toHaveLength(2);
  });
});

describe('the down arrow at the end of a code block', () => {
  const open = (source: string, at?: number) => {
    const editor = editorWith(source);
    registerCodeExit(editor);
    caret(editor, 'npm start', at);
    return editor;
  };

  test('goes on below it when nothing is there', () => {
    const editor = open('Text\n``` npm start');
    expect(key(editor, KEY_ARROW_DOWN_COMMAND)).toBe(true);
    type(editor, 'Next');
    expect(read(editor)).toBe('Text\n``` npm start\nNext');
  });

  test('works in a callout', () => {
    const editor = open('<callout>\n  ``` npm start\nText');
    key(editor, KEY_ARROW_DOWN_COMMAND);
    type(editor, 'Next');
    expect(read(editor)).toBe('<callout>\n  ``` npm start\n  Next\nText');
  });

  test('moves as usual inside the code and above another block', () => {
    expect(key(open('``` npm start', 3), KEY_ARROW_DOWN_COMMAND)).toBe(false);
    expect(key(open('``` npm start\nText'), KEY_ARROW_DOWN_COMMAND)).toBe(
      false
    );
    expect(
      key(open('``` npm start'), KEY_ARROW_DOWN_COMMAND, { shiftKey: true })
    ).toBe(false);
  });
});

describe('Enter in the title of a section', () => {
  test('goes to the empty text below', () => {
    const editor = editorWith('<toggle> Title');
    caret(editor, 'Title');
    enter(editor);
    type(editor, 'Body');
    expect(read(editor)).toBe('<toggle> Title\n  Body');
  });

  test('takes along what is behind the caret', () => {
    const editor = editorWith('<card> Title\n  Body');
    caret(editor, 'Title', 2);
    enter(editor);
    type(editor, '!');
    expect(read(editor)).toBe('<card> Ti\n  !tle\n  Body');
    undo(editor);
  });

  test('makes a new line in the text of a section, as before', () => {
    const editor = editorWith('<toggle> Title\n  Body');
    caret(editor, 'Body');
    enter(editor);
    type(editor, 'More');
    expect(read(editor)).toBe('<toggle> Title\n  Body\n  More');
  });
});

test('Enter in a pull quote goes on below it', () => {
  const editor = editorWith('Text');
  update(editor, () => {
    const quote = $createPullQuoteNode().append($createTextNode('Quote'));
    $getRoot().getFirstChildOrThrow().insertBefore(quote);
  });
  caret(editor, 'Quote');
  enter(editor);
  type(editor, 'After');
  expect(read(editor)).toBe('<pull-quote> Quote\nAfter\nText');
});

test('a toolbar that is shown later knows what can be undone', () => {
  const editor = editorWith('Text');
  registerUndoState(editor);
  caret(editor, 'Text');
  type(editor, '!');
  expect(getEditorControlSnapshot(editor)).toMatchObject({ canUndo: true });
  const close = subscribeEditorControls(editor, () => undefined);
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  flush(editor);
  close();
  subscribeEditorControls(editor, () => undefined);
  expect(getEditorControlSnapshot(editor)).toMatchObject({ canRedo: true });
});

describe('several paragraphs pasted into a section', () => {
  const paste = (source: string, ...lines: string[]) => {
    const editor = editorWith(source);
    caret(editor, 'AB', 1);
    update(editor, () => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) throw new Error('no caret');
      $insertNodesAt(
        lines.map((line) =>
          $createParagraphNode().append($createTextNode(line))
        ),
        selection
      );
    });
    type(editor, '|');
    return read(editor);
  };

  test('stay paragraphs, and join the text around the caret', () => {
    expect(paste('<toggle> Title\n  AB\n  End', '1', '2', '3')).toBe(
      '<toggle> Title\n  A1\n  2\n  3|B\n  End'
    );
    expect(paste('<columns>\n  |\n    AB\n  |\n    C', '1', '2')).toBe(
      '<columns>\n  |\n    A1\n    2|B\n  |\n    C'
    );
  });

  test('a title keeps the first line, the others go below it', () => {
    expect(paste('<card> AB\n  Body', '1', '2')).toBe(
      '<card> A1\n  2|B\n  Body'
    );
    expect(paste('<card> AB\n  Body', '1')).toBe('<card> A1|B\n  Body');
  });
});

test('a divider takes the place of the empty line at the caret', () => {
  const editor = editorWith('Text\n_\nEnd');
  registerHorizontalRule(editor, $insertDivider);
  update(editor, () => $getRoot().getChildAtIndex(1)?.selectStart());
  insertHorizontalRule(editor);
  flush(editor);
  type(editor, 'Next');
  expect(read(editor)).toBe('Text\n<hr>\nNext\nEnd');
});
