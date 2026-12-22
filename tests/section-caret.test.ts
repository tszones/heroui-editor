import { expect, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  createEditor,
  type LexicalEditor,
  SELECTION_CHANGE_COMMAND,
} from 'lexical';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  $splitLanes,
  SplitBlockNode,
  SplitLaneNode,
} from '../src/split-block.ts';
import { registerSplitBlock } from '../src/split-block-keys.ts';

const discrete = { discrete: true } as const;

/** "above", a closed section with a title and hidden text, maybe "below". */
function closedSection(below?: string): LexicalEditor {
  const editor = createEditor({
    nodes: [SplitBlockNode, SplitLaneNode],
    onError(error) {
      throw error;
    },
  });
  registerSplitBlock(editor);
  editor.update(() => {
    const $line = (text: string) =>
      $createParagraphNode().append($createTextNode(text));
    const section = $createSplitBlockNode('collapsible');
    const [title, body] = $splitLanes(section);
    title?.append($line('Title'));
    body?.append($line('hidden'));
    section.setOpen(false);
    $getRoot().append($line('above'), section);
    if (below !== undefined) $getRoot().append($line(below));
  }, discrete);
  return editor;
}

function $caret(text: string, offset: number) {
  const node = $getRoot()
    .getAllTextNodes()
    .find((item) => item.getTextContent() === text);
  if (!$isTextNode(node)) throw new Error(`"${text}" is not in the document`);
  node.select(offset, offset);
}

/** What a browser does with a key: it moves the caret, and the editor hears. */
function move(editor: LexicalEditor, from: string, to: [string, number]) {
  editor.update(() => $caret(from, 0), discrete);
  editor.update(() => {
    $caret(...to);
    editor.dispatchCommand(SELECTION_CHANGE_COMMAND, undefined);
  }, discrete);
  return read(editor);
}

function read(editor: LexicalEditor) {
  return editor.getEditorState().read(() => {
    const selection = $getSelection();
    const section = $getRoot().getChildren().find($isSplitBlockNode);
    if (!$isRangeSelection(selection)) return null;
    const { anchor } = selection;
    return {
      caret: [anchor.getNode().getTextContent(), anchor.offset],
      open: section?.isOpen(),
    };
  });
}

test('a caret sent to the end of the document stops at the closed title', () => {
  const editor = closedSection();
  expect(move(editor, 'above', ['hidden', 6])).toEqual({
    caret: ['Title', 5],
    open: false,
  });
});

test('a caret from below stops at the closed title', () => {
  const editor = closedSection('below');
  expect(move(editor, 'below', ['hidden', 6])?.caret).toEqual(['Title', 5]);
});

test('a caret leaving the closed title goes to the next block', () => {
  const editor = closedSection('below');
  expect(move(editor, 'Title', ['hidden', 0])?.caret).toEqual(['below', 0]);
});

test('a caret leaves an open section alone', () => {
  const editor = closedSection();
  editor.update(
    () => $getRoot().getChildren().find($isSplitBlockNode)?.setOpen(true),
    discrete
  );
  expect(move(editor, 'above', ['hidden', 6])).toEqual({
    caret: ['hidden', 6],
    open: true,
  });
});

test('joining the line below with a closed section opens it', () => {
  const editor = closedSection('below');
  editor.update(() => {
    $caret('below', 0);
    const selection = $getSelection();
    if ($isRangeSelection(selection)) selection.deleteCharacter(true);
  }, discrete);
  const after = editor.getEditorState().read(() => $getRoot().getTextContent());
  expect(after).toContain('hiddenbelow');
  expect(read(editor)?.open).toBe(true);
});
