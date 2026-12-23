import { describe, expect, test } from 'bun:test';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  createEditor,
  KEY_ARROW_DOWN_COMMAND,
  KEY_ARROW_UP_COMMAND,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalCommand,
  type LexicalEditor,
} from 'lexical';
import type {
  SuggestionMenuDefinition,
  SuggestionMenuItem,
} from '../src/index.ts';
import { $suggestionMatch } from '../src/suggestions.ts';
import { TriggerMenuController } from '../src/trigger-menu-controller.ts';
import {
  $readTriggerMenuMatch,
  matchTriggerText,
} from '../src/trigger-menu-match.ts';

const insert = (title: string): SuggestionMenuItem => ({
  title,
  command: () => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) selection.insertText(title);
  },
});
const definition = (
  options: Partial<SuggestionMenuDefinition> = {}
): SuggestionMenuDefinition => ({
  trigger: '#',
  items: () => [insert('Topic')],
  ...options,
});
function write(editor: LexicalEditor, text: string, offset = text.length) {
  editor.update(
    () => {
      const node = $createTextNode(text);
      $getRoot().clear().append($createParagraphNode().append(node));
      node.select(offset, offset);
    },
    { discrete: true }
  );
}
function setup(menus = [definition()]) {
  const editor = createEditor({
    onError: (error) => {
      throw error;
    },
  });
  const controller = new TriggerMenuController(editor, menus, 'test-menu');
  const dispose = controller.subscribe(() => {});
  return { editor, controller, dispose };
}
function key<T extends KeyboardEvent | null>(
  editor: LexicalEditor,
  command: LexicalCommand<T>,
  event = { preventDefault() {}, stopPropagation() {} }
) {
  let handled = false;
  editor.update(
    () => {
      handled = editor.dispatchCommand(command, event as T);
    },
    { discrete: true }
  );
  return handled;
}
function text(editor: LexicalEditor) {
  return editor.getEditorState().read(() => $getRoot().getTextContent());
}

describe('literal trigger matching', () => {
  test('supports punctuation, multicharacters, boundaries, spaces and line starts', () => {
    for (const trigger of ['/', '@', '#', '$', '::', '[']) {
      expect(
        matchTriggerText(`(${trigger}query`, [definition({ trigger })])?.query
      ).toBe('query');
    }
    expect(
      matchTriggerText('email@name', [definition({ trigger: '@' })])
    ).toBeNull();
    expect(
      matchTriggerText('a#tag', [definition({ allowedPrefixes: null })])?.query
    ).toBe('tag');
    expect(
      matchTriggerText('x/#tag', [definition({ allowedPrefixes: ['/'] })])
        ?.query
    ).toBe('tag');
    expect(
      matchTriggerText(' #tag', [definition({ allowedPrefixes: [] })])
    ).toBeNull();
    expect(matchTriggerText('#two words', [definition()])).toBeNull();
    expect(
      matchTriggerText('#two words', [definition({ allowSpaces: true })])?.query
    ).toBe('two words');
    expect(
      matchTriggerText('#one\ntwo', [definition({ allowSpaces: true })])
    ).toBeNull();
    expect(
      matchTriggerText('text #a', [definition({ startOfLine: true })])
    ).toBeNull();
    expect(
      matchTriggerText('text\n#a', [definition({ startOfLine: true })])?.query
    ).toBe('a');
    expect(matchTriggerText('#a', [definition({ disabled: true })])).toBeNull();
    expect(matchTriggerText('a', [definition({ trigger: '' })])).toBeNull();
  });
  test('longest overlapping trigger wins and equal definitions use declaration order', () => {
    const long = definition({ trigger: '##' });
    expect(
      matchTriggerText('##x', [definition({ allowedPrefixes: null }), long])
        ?.menu
    ).toBe(long);
    const first = definition();
    expect(matchTriggerText('#x', [first, definition()])?.menu).toBe(first);
  });
});

test('selection replaces only trigger through caret, across formatting, as one update', () => {
  const { editor, controller, dispose } = setup();
  editor.update(
    () => {
      const tail = $createTextNode('opic suffix').toggleFormat('bold');
      $getRoot().append(
        $createParagraphNode().append($createTextNode('Keep #t'), tail)
      );
      tail.select(4, 4);
    },
    { discrete: true }
  );
  expect(controller.getSnapshot()?.match.query).toBe('topic');
  expect(key(editor, KEY_ENTER_COMMAND)).toBe(true);
  expect(text(editor)).toBe('Keep Topic suffix');
  expect(controller.getSnapshot()).toBeNull();
  dispose();
});

test('line breaks and non-collapsed/code selections respect trigger boundaries', () => {
  const { editor, controller, dispose } = setup([
    definition({ startOfLine: true }),
  ]);
  editor.update(
    () => {
      const node = $createTextNode('#tag');
      $getRoot().append(
        $createParagraphNode().append(
          $createTextNode('Before'),
          $createLineBreakNode(),
          node
        )
      );
      node.selectEnd();
    },
    { discrete: true }
  );
  expect(controller.getSnapshot()?.match.query).toBe('tag');
  editor.update(
    () => {
      $getRoot().getAllTextNodes().at(-1)?.select(0, 2);
    },
    { discrete: true }
  );
  expect(controller.getSnapshot()).toBeNull();
  write(editor, '#tag');
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) selection.toggleFormat('code');
      expect($readTriggerMenuMatch([definition()])).toBeNull();
    },
    { discrete: true }
  );
  dispose();
});

test('onSelect overrides command after removing the matched text', () => {
  let seen = '';
  const { editor, dispose } = setup([
    definition({
      onSelect: ({ query, item, editor: selectedEditor }) => {
        seen = query + ':' + item.title + ':' + $getRoot().getTextContent();
        expect(selectedEditor).toBe(editor);
        item.command(selectedEditor);
      },
    }),
  ]);
  write(editor, 'Before #t');
  key(editor, KEY_ENTER_COMMAND);
  expect(seen).toBe('t:Topic:Before ');
  expect(text(editor)).toBe('Before Topic');
  dispose();
});

test('keyboard highlight, Escape suppression, Tab and IME do not steal focus', () => {
  const { editor, controller, dispose } = setup([
    definition({ items: () => [insert('One'), insert('Two')] }),
  ]);
  write(editor, '#');
  expect(key(editor, KEY_ARROW_DOWN_COMMAND)).toBe(true);
  expect(controller.getSnapshot()?.activeIndex).toBe(1);
  key(editor, KEY_ARROW_UP_COMMAND);
  expect(controller.getSnapshot()?.activeIndex).toBe(0);
  expect(
    key(editor, KEY_ENTER_COMMAND, {
      stopPropagation() {},
      preventDefault() {},
      isComposing: true,
    } as KeyboardEvent)
  ).toBe(false);
  expect(text(editor)).toBe('#');
  expect(
    key(editor, KEY_ENTER_COMMAND, {
      stopPropagation() {},
      preventDefault() {},
      keyCode: 229,
    } as KeyboardEvent)
  ).toBe(false);
  expect(key(editor, KEY_ESCAPE_COMMAND)).toBe(true);
  controller.refresh();
  expect(controller.getSnapshot()).toBeNull();
  write(editor, '#a');
  expect(controller.getSnapshot()).not.toBeNull();
  let prevented = false;
  expect(
    key(editor, KEY_TAB_COMMAND, {
      stopPropagation() {},
      preventDefault() {
        prevented = true;
      },
    })
  ).toBe(false);
  expect(prevented).toBe(false);
  expect(controller.getSnapshot()).toBeNull();
  dispose();
});

test('disabled menus, read-only changes and disposal close without executing commands', () => {
  const disabled = setup([definition({ disabled: true })]);
  write(disabled.editor, '#');
  expect(disabled.controller.getSnapshot()).toBeNull();
  disabled.dispose();
  const { editor, controller, dispose } = setup();
  write(editor, '#');
  editor.setEditable(false);
  expect(controller.getSnapshot()).toBeNull();
  expect(key(editor, KEY_ENTER_COMMAND)).toBe(false);
  expect(text(editor)).toBe('#');
  editor.setEditable(true);
  write(editor, '#a');
  dispose();
  expect(controller.getSnapshot()).toBeNull();
});

test('async results cannot replace newer queries, reopen a dismissed menu or survive disposal', async () => {
  const requests: {
    query: string;
    signal: AbortSignal;
    resolve: (items: SuggestionMenuItem[]) => void;
  }[] = [];
  const { editor, controller, dispose } = setup([
    definition({
      items: ({ query, signal }) =>
        new Promise((resolve) => requests.push({ query, signal, resolve })),
    }),
  ]);
  write(editor, '#a');
  write(editor, '#ab');
  expect(requests.map((request) => request.query)).toEqual(['a', 'ab']);
  expect(requests[0]?.signal.aborted).toBe(true);
  requests[1]?.resolve([insert('New')]);
  await Promise.resolve();
  expect(controller.getSnapshot()?.items[0]?.title).toBe('New');
  requests[0]?.resolve([insert('Old')]);
  await Promise.resolve();
  expect(controller.getSnapshot()?.items[0]?.title).toBe('New');
  write(editor, '#abc');
  key(editor, KEY_ESCAPE_COMMAND);
  requests[2]?.resolve([insert('Closed')]);
  await Promise.resolve();
  expect(controller.getSnapshot()).toBeNull();
  write(editor, '#abcd');
  dispose();
  requests[3]?.resolve([insert('Unmounted')]);
  await Promise.resolve();
  expect(controller.getSnapshot()).toBeNull();
});

test('rejected sources show an empty result, and stale selection never runs an item', async () => {
  const failure = setup([
    definition({
      items: async () => {
        throw new Error('offline');
      },
    }),
  ]);
  write(failure.editor, '#');
  await Promise.resolve();
  expect(failure.controller.getSnapshot()?.items).toEqual([]);
  expect(failure.controller.getSnapshot()?.pending).toBe(false);
  failure.dispose();
  const { editor, controller, dispose } = setup();
  write(editor, '#t');
  const oldItem = controller.getSnapshot()?.items[0];
  write(editor, 'Unrelated');
  controller.select(oldItem);
  expect(text(editor)).toBe('Unrelated');
  dispose();
});

test('built-in mention and word matches continue alongside unrelated triggers', () => {
  const editor = createEditor();
  write(editor, '@Mi');
  editor.getEditorState().read(() => {
    expect($readTriggerMenuMatch([definition()])).toBeNull();
    expect(
      $suggestionMatch('@Mi', { mentions: [{ id: 'm', name: 'Mina' }] })
        ?.matchingString
    ).toBe('@Mi');
  });
  write(editor, 'rel');
  editor.getEditorState().read(() => {
    expect($readTriggerMenuMatch([definition()])).toBeNull();
    expect(
      $suggestionMatch('rel', { completions: ['release'] })?.matchingString
    ).toBe('rel');
  });
});
