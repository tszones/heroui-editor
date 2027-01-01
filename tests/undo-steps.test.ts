import { expect, test } from 'bun:test';
import { signal } from '@lexical/extension';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { registerRichText } from '@lexical/rich-text';
import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  $setCompositionKey,
  COMMAND_PRIORITY_HIGH,
  COMPOSITION_END_TAG,
  COMPOSITION_START_TAG,
  createEditor,
  FORMAT_TEXT_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  PASTE_TAG,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import { isApplePlatform } from '../src/platform.ts';
import { registerTextShortcuts } from '../src/text-shortcuts.ts';
import { registerUndoState } from '../src/undo-state.ts';
import { registerUndoSteps } from '../src/undo-steps.ts';
import { createRandom } from './support/random-document.ts';

/** Replaces the last characters before the caret. */
function $replaceBefore(count: number, value: string) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const node = selection.anchor.getNode();
  const { offset } = selection.anchor;
  if (!$isTextNode(node)) {
    if (value) selection.insertText(value);
    return;
  }
  node.spliceText(offset - count, count, value, true);
}

const insert = (value: string) => {
  const selection = $getSelection();
  if ($isRangeSelection(selection)) selection.insertText(value);
};

type Change = (run: () => void, ...tag: string[]) => void;

const keyboard = (change: Change, wait: (milliseconds: number) => void) => ({
  /** One key after another. */
  type(value: string, gap = 120) {
    for (const char of value) {
      wait(gap);
      change(() => insert(char));
    }
  },
  /** Words from an input method, with their letters shown on the way. */
  compose(...words: string[]) {
    for (const word of words) {
      wait(250);
      let shown = 0;
      for (const letters of ['a', 'ab']) {
        change(
          () => {
            $replaceBefore(shown, letters);
            const selection = $getSelection();
            if ($isRangeSelection(selection))
              $setCompositionKey(selection.anchor.key);
          },
          ...(shown ? [] : [COMPOSITION_START_TAG])
        );
        shown = letters.length;
        wait(180);
      }
      wait(500);
      change(() => {
        $replaceBefore(shown, word);
        $setCompositionKey(null);
      }, COMPOSITION_END_TAG);
    }
  },
  back(count = 1, gap = 120) {
    for (let i = 0; i < count; i += 1) {
      wait(gap);
      change(() => $replaceBefore(1, ''));
    }
  },
});

/** An editor with a clock of its own. `merged: false` is Lexical by itself. */
function open({ merged = true } = {}) {
  const editor = createEditor({
    onError(error) {
      throw error;
    },
  });
  let time = 1000;
  registerRichText(editor);
  const change = (run: () => void, ...tag: string[]) =>
    editor.update(run, { discrete: true, tag });
  change(() => $getRoot().clear().selectEnd().insertParagraph());
  const history = createEmptyHistoryState();
  registerHistory(editor, history, 300, () => time);
  if (merged)
    registerUndoSteps(
      editor,
      () => history,
      () => time
    );
  change(() => $getRoot().selectEnd());
  const steps = {
    wait: (milliseconds: number) => {
      time += milliseconds;
    },
    ...keyboard(change, (milliseconds) => {
      time += milliseconds;
    }),
    enter: () =>
      change(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertParagraph();
      }),
    paste: (value: string) => change(() => insert(value), PASTE_TAG),
    bold: () =>
      change(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.toggleFormat('bold');
      }),
    caret: (at: number) =>
      change(() => {
        const node = $getRoot().getAllTextNodes()[0];
        node?.select(at, at);
      }),
    undo: () => send(editor, UNDO_COMMAND),
    redo: () => send(editor, REDO_COMMAND),
    text: () => editor.read(() => $getRoot().getTextContent()),
    count: () => history.undoStack.length,
    editor,
    history,
  };
  return steps;
}

function send(editor: LexicalEditor, command: typeof UNDO_COMMAND) {
  editor.dispatchCommand(command, undefined);
  editor.update(() => undefined, { discrete: true });
}

/** How often undo has to be pressed until nothing is left. */
function presses(page: ReturnType<typeof open>): number {
  let count = 0;
  while (page.count() > 0 && count < 1000) {
    page.undo();
    count += 1;
  }
  return count;
}

const english =
  'We moved the launch to Friday, because two reports were still open. The team in Berlin tested the new flow on a slow phone. Nothing got lost, and the page stayed quick. We will write to everybody on Monday.';
const chinese = [
  ...['我们', '把', '上线', '时间', '改到', '周五', '，', '因为', '还有'],
  ...['两个', '问题', '没有', '关掉', '。', '柏林', '的', '同事', '用', '一台'],
  ...['很慢', '的', '手机', '试了', '新的', '流程', '，', '内容', '没有'],
  ...['丢失', '，', '页面', '也', '一直', '很快', '。', '周一', '我们', '会'],
  ...['写信', '告诉', '所有人', '。', '这次', '一共', '改了', '十二', '处'],
  ...['，', '其中', '三处', '是', '用户', '写信', '提的', '。', '下一次'],
  ...['上线', '之前', '，', '我们', '先', '请', '两位', '没有', '看过', '的'],
  ...['人', '写', '一篇', '长', '文档', '，', '再', '决定', '要不要', '发布'],
  ...['。', '如果', '他们', '停下来', '问', '怎么', '做', '，', '就', '说明'],
  ...['这里', '还', '不够', '清楚', '，', '应该', '先', '改好', '。'],
  ...['每个', '人', '写完', '以后', '，', '把', '碰到', '的', '麻烦', '记'],
  ...['下来', '，', '按', '次数', '从', '多', '到', '少', '排', '好', '。'],
  ...['最后', '一天', '只', '修', '问题', '，', '不', '加', '新', '功能', '。'],
];

test('undo goes back a sentence at a time', () => {
  const page = open();
  page.type('One two. Three four.');
  page.undo();
  expect(page.text()).toBe('One two. ');
  page.undo();
  expect(page.text()).toBe('');
  page.redo();
  expect(page.text()).toBe('One two. ');
  page.redo();
  expect(page.text()).toBe('One two. Three four.');
});

test('200 characters take a press per sentence, also from an input method', () => {
  const counted = [true, false].map((merged) => {
    const typed = open({ merged });
    typed.type(english);
    const composed = open({ merged });
    composed.compose(...chinese);
    return [presses(typed), presses(composed)];
  });
  expect(english.length).toBeGreaterThan(200);
  expect(chinese.join('').length).toBeGreaterThan(200);
  console.info(`presses for 200 characters: ${JSON.stringify(counted)}`);
  expect(counted[0]).toEqual([4, 8]);
});

test('a pause, a new line, a paste and a format end the step', () => {
  const page = open();
  page.type('one');
  page.wait(2500);
  page.type(' two');
  page.enter();
  page.type('three');
  page.paste('PASTED');
  page.type('four');
  page.bold();
  page.type('five');
  const seen = [page.text()];
  while (page.count()) {
    page.undo();
    seen.push(page.text());
  }
  expect(seen).toEqual([
    'one two\n\nthreePASTEDfourfive',
    'one two\n\nthreePASTEDfour',
    'one two\n\nthreePASTED',
    'one two\n\nthree',
    'one two\n\n',
    'one two',
    'one',
    '',
  ]);
});

function pressBold(editor: LexicalEditor) {
  const apple = isApplePlatform();
  editor.dispatchCommand(KEY_DOWN_COMMAND, {
    key: 'b',
    ctrlKey: !apple,
    metaKey: apple,
    shiftKey: false,
    altKey: false,
    preventDefault() {},
  } as KeyboardEvent);
}

test('a blocked shortcut leaves the undo range of a later edit alone', () => {
  const page = open();
  const { editor, history } = page;
  registerUndoState(editor, { historyState: signal(history) });
  registerTextShortcuts(editor);
  editor.registerCommand(
    FORMAT_TEXT_COMMAND,
    () => true,
    COMMAND_PRIORITY_HIGH
  );
  page.type('alpha beta gamma');
  const $select = (to: number) =>
    $getRoot().getAllTextNodes()[0].select(10, to);
  editor.update(() => $select(7), { discrete: true });
  const before = editor.getEditorState();
  editor.update(
    () => {
      $select(6);
      pressBold(editor);
      $getRoot().selectEnd().insertText('!');
    },
    { discrete: true }
  );
  expect(page.count()).toBe(2);
  expect(history.undoStack.at(-1)?.editorState).toBe(before);
  page.undo();
  expect(page.text()).toBe('alpha beta gamma');
  expect(editor.read(() => $getSelection()?.getTextContent())).toBe('eta');
  page.redo();
  expect(page.text()).toBe('alpha beta gamma!');
});

for (const [word, backward] of [
  ['June ', true],
  ['六月', false],
] as const) {
  const direction = backward ? 'backward' : 'forward';
  test(`undo keeps the full ${direction} range of a format shortcut`, () => {
    const page = open();
    const { editor, history } = page;
    registerUndoState(editor, { historyState: signal(history) });
    registerTextShortcuts(editor);
    const line = `River ${word}Spring`;
    page.type(line);
    const start = 'River '.length;
    const end = start + word.length;
    const anchor = backward ? end : start;
    const focus = backward ? start : end;
    const $select = (to: number) =>
      $getRoot().getAllTextNodes()[0].select(anchor, to);
    // The last Shift+Arrow is visible, but selectionchange hasn't committed
    // it. Lexical reads that final range in the same update as the shortcut.
    editor.update(() => $select(focus + (backward ? 1 : -1)), {
      discrete: true,
    });
    editor.update(
      () => {
        $select(focus);
        pressBold(editor);
      },
      { discrete: true }
    );
    const check = (bold: string) =>
      editor.read(() => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) throw new Error('Expected a range');
        expect(selection.getTextContent()).toBe(word);
        expect(selection.isBackward()).toBe(backward);
        expect($getRoot().getTextContent()).toBe(line);
        const marked = $getRoot()
          .getAllTextNodes()
          .filter((node) => node.hasFormat('bold'));
        const text = marked.map((node) => node.getTextContent()).join('');
        expect(text).toBe(bold);
      });
    expect(page.count()).toBe(2);
    check(word);
    page.undo();
    expect(page.count()).toBe(1);
    check('');
    page.redo();
    check(word);
    page.undo();
    page.type('X');
    expect(page.text()).toBe('River XSpring');
  });
}

for (const [word, backward] of [
  ['June ', true],
  ['六月', false],
] as const) {
  test(`quickly extending ${word} after undo replaces the whole range`, () => {
    const page = open();
    const { editor, history } = page;
    registerUndoState(editor, { historyState: signal(history) });
    registerTextShortcuts(editor);
    page.type(`River ${word}Spring`);
    const start = 'River '.length;
    const end = start + word.length;
    const select = (full: boolean) => {
      const node = $getRoot().getAllTextNodes()[0];
      if (backward) node.select(end, full ? start : start + 1);
      else node.select(start, full ? end : end - 1);
    };
    editor.update(() => select(false), { discrete: true });
    editor.update(() => pressBold(editor), { discrete: true });
    page.undo();
    expect(editor.read(() => $getSelection()?.getTextContent())).toBe(
      backward ? word.slice(1) : word.slice(0, -1)
    );
    editor.update(() => {
      select(true);
      pressBold(editor);
    }, { discrete: true });
    page.undo();
    expect(editor.read(() => $getSelection()?.getTextContent())).toBe(word);
    page.redo();
    page.undo();
    page.type('X');
    expect(page.text()).toBe('River XSpring');
  });
}

test('a slip of the finger belongs to the sentence, more than that does not', () => {
  const page = open();
  page.type('A shrot');
  page.back(3);
  page.type('ort line');
  page.undo();
  expect(page.text()).toBe('');
  page.redo();
  page.back(11);
  page.type('new');
  expect(page.text()).toBe('Anew');
  page.undo();
  page.undo();
  // Everything that was deleted is back.
  expect(page.text()).toBe('A short line');
});

test('what was typed somewhere else is a step of its own', () => {
  const page = open();
  page.type('start');
  page.caret(0);
  page.type('re');
  page.undo();
  expect(page.text()).toBe('start');
});

test('a typed text after an undo starts again and drops the redo', () => {
  const page = open();
  page.type('One. ');
  page.type('Two');
  page.undo();
  page.type('Three');
  expect(page.history.redoStack).toHaveLength(0);
  page.undo();
  expect(page.text()).toBe('One. ');
});

/**
 * Whatever is done, undo only shows documents that were there before, in
 * order, and redo comes back to the last one, letter for letter.
 */
test('undo to the start and redo to the end keep every letter', () => {
  const words = ['字', '句子', '。', '，', 'word ', 'end. ', '👍', 'a'];
  for (let seed = 1; seed <= 400; seed += 1) {
    const random = createRandom(seed);
    const page = open();
    const states: string[] = [];
    const json = () => JSON.stringify(page.editor.getEditorState().toJSON());
    // The letters of a word that is still being chosen are no state to go to.
    page.editor.registerUpdateListener(() => {
      if (!page.editor.isComposing()) states.push(json());
    });
    const begin = json();
    for (let step = 0; step < 40; step += 1) {
      const pick = random.number();
      if (pick < 0.3) page.type(random.pick(words));
      else if (pick < 0.55) page.compose(random.pick(words));
      else if (pick < 0.68) page.back(1 + random.integer(14));
      else if (pick < 0.74) page.enter();
      else if (pick < 0.78) page.paste('粘贴 text');
      else if (pick < 0.82) page.bold();
      else if (pick < 0.88) page.caret(random.integer(3));
      else if (pick < 0.92) page.wait(2500);
      else if (pick < 0.97) page.undo();
      else page.redo();
    }
    while (page.history.redoStack.length) page.redo();
    const known = new Set([begin, ...states]);
    const end = json();
    const shown: string[] = [];
    while (page.count()) {
      page.undo();
      shown.push(json());
    }
    expect({ seed, begin: json() === begin }).toEqual({ seed, begin: true });
    expect({ seed, all: shown.every((one) => known.has(one)) }).toEqual({
      seed,
      all: true,
    });
    const back = shown.slice(0, -1).reverse();
    for (const expected of [...back, end]) {
      page.redo();
      expect({ seed, same: json() === expected }).toEqual({ seed, same: true });
    }
  }
}, 60_000);
