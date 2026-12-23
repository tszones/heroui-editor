import { expect, test } from 'bun:test';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { $createLinkNode, LinkNode } from '@lexical/link';
import {
  $createListItemNode,
  $createListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import { $createHeadingNode, HeadingNode } from '@lexical/rich-text';
import {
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
  UNDO_COMMAND,
} from 'lexical';
import { Heading2 } from 'lucide-react';
import type { MenuSessionRule } from '../src/menu-session-rules.ts';
import { runSlashItem, type SlashItem } from '../src/slash-menu-items.ts';
import { slashMenuRule } from '../src/slash-menu-rule.ts';
import { suggestionMenuRule } from '../src/suggestion-menu-rule.ts';
import { $getMentionId } from '../src/suggestions.ts';
import { TriggerMenuController } from '../src/trigger-menu-controller.ts';
import type { SuggestionMenuItem } from '../src/trigger-menu-types.ts';

function write(editor: LexicalEditor, value: string, offset = value.length) {
  editor.update(
    () => {
      const node = $createTextNode(value);
      $getRoot().clear().append($createParagraphNode().append(node));
      node.select(offset, offset);
    },
    { discrete: true }
  );
}
function key<T extends KeyboardEvent | null>(
  editor: LexicalEditor,
  command: LexicalCommand<T>,
  extra: Partial<KeyboardEvent> = {}
) {
  let handled = false;
  editor.update(
    () => {
      handled = editor.dispatchCommand(command, {
        preventDefault() {},
        stopPropagation() {},
        ...extra,
      } as T);
    },
    { discrete: true }
  );
  return handled;
}
function text(editor: LexicalEditor) {
  return editor.getEditorState().read(() => $getRoot().getTextContent());
}
function insert(title: string): SuggestionMenuItem {
  return {
    title,
    command() {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) selection.insertText(title);
    },
  };
}
function setup(custom: readonly MenuSessionRule[] = []) {
  const editor = createEditor({
    nodes: [HeadingNode, ListNode, ListItemNode, LinkNode],
    onError(error) {
      throw error;
    },
  });
  const items: SlashItem[] = [
    {
      id: 'heading',
      label: 'Heading',
      hint: '',
      icon: Heading2,
      run() {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) return;
        const block = selection.anchor.getNode();
        const heading = $createHeadingNode('h2');
        block.replace(heading);
        heading.selectStart();
      },
    },
  ];
  const slash = slashMenuRule(
    items,
    (item) => runSlashItem(editor, item, () => {}),
    'Insert block'
  );
  const suggestions = suggestionMenuRule(
    {
      emoji: true,
      mentions: [
        { id: 'm', name: 'Mina' },
        { id: 'l', name: 'Leo' },
      ],
      completions: ['release notes'],
    },
    'Suggestions'
  );
  const controller = new TriggerMenuController(
    editor,
    [...custom, slash, suggestions],
    'writing-menu'
  );
  const dispose = controller.subscribe(() => {});
  return { editor, controller, dispose };
}

test('one session switches between slash, built-in suggestions and custom triggers', () => {
  const { editor, controller, dispose } = setup([
    { trigger: '#', items: () => [insert('Topic')] },
  ]);
  for (const [query, kind, label] of [
    ['/head', 'slash', 'Heading'],
    ['@Mi', 'suggestion', 'Mina'],
    ['rel', 'suggestion', 'release notes'],
    [':wave', 'suggestion', ':wave:'],
    ['#t', undefined, 'Topic'],
  ] as const) {
    write(editor, query);
    expect(controller.getSnapshot()?.match.menu.kind).toBe(kind);
    expect(controller.getSnapshot()?.items[0]?.title).toBe(label);
    key(editor, KEY_ENTER_COMMAND);
    expect(controller.getSnapshot()).toBeNull();
  }
  expect(text(editor)).toBe('Topic');
  dispose();
});

test('a menu that React lets go of and takes back is open again', () => {
  const { editor, controller, dispose } = setup();
  // Only an editor with a root closes its menu on the way out.
  const element: Partial<HTMLElement> = Object.assign(new EventTarget(), {
    getAttribute: () => null,
    setAttribute() {},
    removeAttribute() {},
  });
  const root = element as HTMLElement;
  write(editor, '/head');
  const registerRootListener = editor.registerRootListener.bind(editor);
  editor.registerRootListener = (listener) => {
    listener(root, null);
    const stop = registerRootListener(listener);
    return () => {
      stop();
      listener(null, root);
    };
  };
  dispose();
  controller.subscribe(() => {})();
  const again = controller.subscribe(() => {});
  expect(controller.getSnapshot()?.items[0]?.title).toBe('Heading');
  again();
});

test('slash keeps paragraph, root, length and caret restrictions; suggestions work in headings/lists', () => {
  const { editor, controller, dispose } = setup();
  for (const value of ['Before /head', '/' + 'a'.repeat(24)]) {
    write(editor, value);
    expect(controller.getSnapshot()).toBeNull();
  }
  write(editor, '/head', 3);
  expect(controller.getSnapshot()).toBeNull();
  for (const container of ['heading', 'list']) {
    editor.update(
      () => {
        const node = $createTextNode('/head');
        $getRoot()
          .clear()
          .append(
            container === 'heading'
              ? $createHeadingNode('h2').append(node)
              : $createListNode('bullet').append(
                  $createListItemNode().append(node)
                )
          );
        node.selectEnd();
      },
      { discrete: true }
    );
    expect(controller.getSnapshot()).toBeNull();
    editor.update(
      () => {
        const node = $getRoot().getAllTextNodes()[0];
        node?.setTextContent('@Mi').selectEnd();
      },
      { discrete: true }
    );
    expect(controller.getSnapshot()?.match.menu.kind).toBe('suggestion');
  }
  dispose();
});

test('custom / overrides built-in even when it cannot match; disabled / leaves built-in available', () => {
  const custom = {
    trigger: '/',
    startOfLine: true,
    items: () => [insert('Custom')],
  };
  const active = setup([custom]);
  write(active.editor, '/');
  expect(active.controller.getSnapshot()?.items[0]?.title).toBe('Custom');
  write(active.editor, '/two words');
  expect(active.controller.getSnapshot()).toBeNull();
  active.dispose();
  const disabled = setup([{ ...custom, disabled: true }]);
  write(disabled.editor, '/head');
  expect(disabled.controller.getSnapshot()?.match.menu.kind).toBe('slash');
  disabled.dispose();
});

test('custom @ takes precedence over mentions, including async pending and empty results', async () => {
  let resolve: (items: readonly SuggestionMenuItem[]) => void = () => {};
  const { editor, controller, dispose } = setup([
    {
      trigger: '@',
      items: () =>
        new Promise((done) => {
          resolve = done;
        }),
    },
  ]);
  write(editor, '@Mi');
  expect(controller.getSnapshot()?.pending).toBe(true);
  expect(controller.getSnapshot()?.match.menu.kind).toBeUndefined();
  expect(key(editor, KEY_ENTER_COMMAND)).toBe(false);
  resolve([]);
  await Promise.resolve();
  expect(controller.getSnapshot()?.items).toEqual([]);
  expect(controller.getSnapshot()?.match.menu.kind).toBeUndefined();
  dispose();
});

test('mentions preserve formatting, identifier, token mode, suffix and undo', async () => {
  const { editor, controller, dispose } = setup();
  const history = createEmptyHistoryState();
  const unregister = registerHistory(editor, history, 1000);
  write(editor, 'Keep @Mi suffix', 8);
  editor.update(
    () => {
      $getRoot()
        .getAllTextNodes()[0]
        ?.toggleFormat('bold')
        .setStyle('font-size: 18px');
    },
    { discrete: true }
  );
  expect(key(editor, KEY_ENTER_COMMAND)).toBe(true);
  expect(text(editor)).toBe('Keep @Mina  suffix');
  editor.getEditorState().read(() => {
    const mention = $getRoot()
      .getAllTextNodes()
      .find((node) => $getMentionId(node));
    expect(mention && $getMentionId(mention)).toBe('m');
    expect(mention?.getMode()).toBe('token');
    expect(mention?.hasFormat('bold')).toBe(true);
    expect(mention?.getStyle()).toBe('font-size: 18px');
  });
  expect(controller.getSnapshot()).toBeNull();
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  await Promise.resolve();
  expect(text(editor)).toBe('Keep @Mi suffix');
  unregister();
  dispose();
});

test('built-ins retain node-local matching and never offer suggestions in code, links or tokens', () => {
  const { editor, controller, dispose } = setup();
  for (const context of ['split', 'code', 'link', 'token']) {
    editor.update(
      () => {
        const node = $createTextNode(context === 'split' ? 'Mi' : '@Mi');
        const paragraph = $createParagraphNode();
        if (context === 'split')
          paragraph.append($createTextNode('@').toggleFormat('bold'), node);
        else if (context === 'code')
          paragraph.append(node.toggleFormat('code'));
        else if (context === 'link')
          paragraph.append($createLinkNode('https://example.com').append(node));
        else paragraph.append(node.setMode('token'));
        $getRoot().clear().append(paragraph);
        node.selectEnd();
      },
      { discrete: true }
    );
    expect(controller.getSnapshot(), context).toBeNull();
  }
  dispose();
});

test('keyboard navigation and Tab retain rule-specific policies; Shift+Enter keeps built-in line breaks', () => {
  const { editor, controller, dispose } = setup();
  write(editor, '@');
  key(editor, KEY_ARROW_UP_COMMAND);
  expect(controller.getSnapshot()?.activeIndex).toBe(1);
  key(editor, KEY_ARROW_DOWN_COMMAND);
  expect(controller.getSnapshot()?.activeIndex).toBe(0);
  expect(key(editor, KEY_ENTER_COMMAND, { shiftKey: true })).toBe(false);
  expect(text(editor)).toBe('@');
  expect(key(editor, KEY_TAB_COMMAND)).toBe(true);
  expect(text(editor)).toBe('@Mina ');
  write(editor, '/head');
  key(editor, KEY_ARROW_UP_COMMAND);
  expect(controller.getSnapshot()?.activeIndex).toBe(0);
  expect(key(editor, KEY_TAB_COMMAND)).toBe(false);
  expect(text(editor)).toBe('/head');
  expect(controller.getSnapshot()).toBeNull();
  dispose();
});

test('IME guards, Escape suppression and read-only apply to every adapter', () => {
  for (const value of ['/head', '@Mi', 'rel', '#t']) {
    const { editor, controller, dispose } = setup([
      { trigger: '#', items: () => [insert('Topic')] },
    ]);
    write(editor, value);
    for (const extra of [{ isComposing: true }, { keyCode: 229 }]) {
      expect(key(editor, KEY_ENTER_COMMAND, extra)).toBe(false);
      expect(key(editor, KEY_TAB_COMMAND, extra)).toBe(false);
      expect(key(editor, KEY_ARROW_DOWN_COMMAND, extra)).toBe(false);
    }
    expect(text(editor)).toBe(value);
    key(editor, KEY_ESCAPE_COMMAND);
    controller.refresh();
    expect(controller.getSnapshot()).toBeNull();
    write(editor, value);
    editor.setEditable(false);
    expect(controller.getSnapshot()).toBeNull();
    expect(key(editor, KEY_ENTER_COMMAND)).toBe(false);
    dispose();
  }
});

test('switching to slash or built-ins aborts pending custom requests and ignores stale results', async () => {
  const requests: {
    signal: AbortSignal;
    resolve: (items: readonly SuggestionMenuItem[]) => void;
  }[] = [];
  const { editor, controller, dispose } = setup([
    {
      trigger: '$',
      items: ({ signal }) =>
        new Promise((resolve) => requests.push({ signal, resolve })),
    },
  ]);
  for (const value of ['/head', '@Mi', 'rel']) {
    write(editor, '$pending');
    const request = requests.at(-1);
    write(editor, value);
    expect(request?.signal.aborted).toBe(true);
    const state = controller.getSnapshot();
    request?.resolve([insert('Stale')]);
    await Promise.resolve();
    expect(controller.getSnapshot()).toBe(state);
  }
  dispose();
});

test('ARIA owner and active descendant are consistent across all adapters and clear on close', () => {
  const { editor, controller, dispose } = setup([
    { trigger: '#', items: () => [insert('Topic')] },
  ]);
  const attributes = new Map<string, string>();
  const root = {
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
    getAttribute: (name: string) => attributes.get(name) ?? null,
  };
  for (const value of ['/head', '@Mi', 'rel', '#t']) {
    write(editor, value);
    controller.syncAria(root);
    expect(attributes.get('aria-controls')).toBe('writing-menu');
    expect(attributes.get('aria-activedescendant')).toBe(
      'writing-menu-option-0'
    );
    controller.close();
    controller.syncAria(root);
    expect(attributes.size).toBe(0);
  }
  dispose();
});
