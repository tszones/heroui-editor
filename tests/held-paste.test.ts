import { expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import {
  $createHeadingNode,
  HeadingNode,
  registerRichText,
} from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_CRITICAL,
  createEditor,
  type EditorState,
  type LexicalEditor,
  PASTE_COMMAND,
  type RangeSelection,
  type TextNode,
} from 'lexical';
import type { Held } from '../src/held-paste.ts';
import { release } from '../src/held-place.ts';
import { $insertNodesAt } from '../src/paste-insert.ts';

/** What each paste brings. */
const texts = new WeakMap<Event, string>();

function pasteOf(text: string): ClipboardEvent {
  const event = new Event('paste') as ClipboardEvent;
  texts.set(event, text);
  return event;
}

/** An editor in which `paste` waits and `arrive` puts in what waited. */
function setup(...lines: string[]) {
  const editor = createEditor({
    nodes: [HeadingNode, CodeNode],
    onError(error) {
      throw error;
    },
  });
  registerRichText(editor);
  let held: Held[] = [];
  let states: EditorState[] = [];
  editor.registerUpdateListener(({ editorState }) => {
    if (held.length) states.push(editorState);
  });
  editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      const text = texts.get(event) ?? '';
      const selection = range();
      if (text.startsWith('# ')) {
        const heading = $createHeadingNode('h1');
        heading.append($createTextNode(text.slice(2)));
        $insertNodesAt([heading], selection);
      } else selection.insertText(text);
      return true;
    },
    COMMAND_PRIORITY_CRITICAL
  );
  const edit = (change: () => void) =>
    editor.update(change, { discrete: true });
  edit(() => {
    for (const line of lines)
      $getRoot().append(
        $createParagraphNode().append(...(line ? [$createTextNode(line)] : []))
      );
  });
  return {
    editor,
    edit,
    paste: (text: string) =>
      edit(() => {
        const from = editor.getEditorState();
        if (!held.length) states = [from];
        const at = $getSelection()?.clone() ?? null;
        held.push({ paste: pasteOf(text), at, from });
      }),
    arrive() {
      const waiting = held;
      held = [];
      release(editor, waiting, states);
      edit(() => {});
    },
    caret: (text: string, offset: number) =>
      edit(() => void find(text).select(offset, offset)),
    write: (text: string) => edit(() => range().insertText(text)),
    lines: () => read(editor),
  };
}

function range(): RangeSelection {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) throw new Error('No caret');
  return selection;
}

function find(text: string): TextNode {
  const node = $getRoot()
    .getAllTextNodes()
    .find((node) => node.getTextContent().includes(text));
  if (!node) throw new Error(`No ${text}`);
  return node;
}

const read = (editor: LexicalEditor) =>
  editor.getEditorState().read(() =>
    $getRoot()
      .getChildren()
      .map((block) => block.getTextContent())
  );

test('goes where it was pasted when the caret has moved on', () => {
  const { paste, caret, write, arrive, lines } = setup('One', 'Two');
  caret('One', 3);
  paste('!');
  caret('Two', 3);
  write(' and');
  arrive();
  write(' more');
  expect(lines()).toEqual(['One!', 'Two and more']);
});

test('stays on its letters when text before it changes', () => {
  const { paste, caret, write, arrive, lines } = setup('One two');
  caret('One two', 7);
  paste('!');
  caret('One two', 0);
  write('Zero ');
  arrive();
  expect(lines()).toEqual(['Zero One two!']);
});

test('stays on its letters when colors split the text of a line', () => {
  const { edit, paste, caret, arrive, lines } = setup('let a = 1;');
  caret('let a', 10);
  paste(' b');
  edit(() => void find('let a').splitText(3, 5));
  arrive();
  expect(lines()).toEqual(['let a = 1; b']);
});

test('goes along when the line becomes a heading', () => {
  const { edit, paste, caret, arrive, lines } = setup('One two');
  caret('One two', 3);
  paste('!');
  edit(() => {
    const line = $getRoot().getFirstChildOrThrow();
    if ($isElementNode(line)) line.replace($createHeadingNode('h2'), true);
  });
  arrive();
  expect(lines()).toEqual(['One! two']);
});

test('goes along when Enter splits the line before it', () => {
  const { edit, paste, caret, arrive, lines } = setup('One two');
  caret('One two', 7);
  paste('!');
  caret('One two', 3);
  edit(() => void range().insertParagraph());
  arrive();
  expect(lines()).toEqual(['One', ' two!']);
});

test('goes along when Backspace joins the line with the one before', () => {
  const { edit, paste, caret, arrive, lines } = setup('One', 'two');
  caret('two', 3);
  paste('!');
  caret('two', 0);
  edit(() => range().deleteCharacter(true));
  arrive();
  expect(lines()).toEqual(['Onetwo!']);
});

test('what is written after a block goes on in that block', () => {
  const { paste, caret, write, arrive, lines } = setup('One', 'Two');
  caret('One', 3);
  paste('# Title');
  write(' goes on');
  arrive();
  write('.');
  expect(lines()).toEqual(['One', 'Title goes on.', 'Two']);
});

test('several in a row keep their order', () => {
  const { paste, caret, write, arrive, lines } = setup('One');
  caret('One', 3);
  paste('A');
  paste('B');
  write(' c ');
  paste('D');
  arrive();
  write('.');
  expect(lines()).toEqual(['OneAB c D.']);
});

test('takes the place of what was selected', () => {
  const { edit, paste, arrive, lines, caret, write } = setup('One two three');
  edit(() => void find('One').select(4, 7));
  paste('2');
  caret('One', 0);
  write('0 ');
  arrive();
  expect(lines()).toEqual(['0 One 2 three']);
});

test('text that no longer exists does not lose the paste', () => {
  const { edit, paste, caret, arrive, lines } = setup('One', 'Two');
  caret('One', 3);
  paste('!');
  edit(() => {
    $getRoot().getFirstChildOrThrow().remove();
    const [node] = $getRoot().getAllTextNodes();
    if ($isTextNode(node)) node.select(3, 3);
  });
  arrive();
  expect(lines()).toEqual(['Two!']);
});
