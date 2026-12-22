import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  type LexicalEditor,
} from 'lexical';
import {
  flush,
  installBlockDom,
  blocks as jsonOf,
  open,
} from './support/block-editor.ts';

installBlockDom();
const api = await import('../src/index.ts');

let hints: ReturnType<typeof spyOn<Console, 'warn'>>;
beforeEach(() => {
  hints = spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  hints.mockRestore();
});

/** The hints of this test. Each appears once per page, so once per file here. */
const hinted = () => hints.mock.calls.map(([text]) => String(text)).join('\n');

function setup(...lines: string[]) {
  const editor = open();
  // Without a page, updates keep the selection a test has set.
  editor.setRootElement(null);
  const keys: string[] = [];
  editor.update(
    () => {
      $getRoot().clear();
      for (const line of lines) {
        const block = $createParagraphNode().append($createTextNode(line));
        $getRoot().append(block);
        keys.push(block.getKey());
      }
    },
    { discrete: true }
  );
  return { editor, keys };
}

function select(editor: LexicalEditor, key: string) {
  editor.update(
    () => {
      const block = editor.getEditorState()._nodeMap.get(key);
      if ($isElementNode(block)) block.select(0, block.getChildrenSize());
    },
    { discrete: true }
  );
  return editor.read(() => $getSelection()?.clone() ?? null);
}

const text = (editor: LexicalEditor) =>
  editor.read(() =>
    $getRoot()
      .getChildren()
      .map((block) => block.getTextContent())
  );
const types = (editor: LexicalEditor) => jsonOf(editor).map(({ type }) => type);

describe('names of 0.5.0', () => {
  test('getters', () => {
    const { editor, keys } = setup('One', 'Two');
    select(editor, keys[1]);
    expect(api.readSelectedBlockKeys(editor)).toEqual([keys[1]]);
    expect(api.readBlockText(editor, keys[0])).toBe('One');
    expect(api.readCommentThreads(editor)).toEqual([]);
    expect(api.readBlockSelection(editor)).toEqual([]);
    expect(editor.read(() => api.$readPendingSuggestions())).toEqual([]);
    expect(hinted()).toContain('readBlockText is now getBlockText');
    expect(hinted()).toContain('readCommentThreads is now getCommentThreads');
  });

  test('changing blocks', async () => {
    const { editor, keys } = setup('One', 'Two', 'Three');
    api.moveBlock(editor, keys[0], keys[2], 'after');
    expect(text(editor)).toEqual(['Two', 'Three', 'One']);
    api.moveBlockBy(editor, keys[0], 'up');
    expect(text(editor)).toEqual(['Two', 'One', 'Three']);
    api.moveBlocksBy(editor, [keys[1], keys[0]], 'down');
    expect(text(editor)).toEqual(['Three', 'Two', 'One']);
    select(editor, keys[1]);
    api.applyBlockType(editor, 'h2');
    await flush();
    expect(types(editor)).toEqual(['paragraph', 'heading', 'paragraph']);
    expect(api.editorBlocks).toBe(api.blockIds);
    expect(hinted()).toContain('dropBlocks(editor, [key], { target, side })');
  });

  test('suggestions', () => {
    const { editor } = setup('The draft is ready.', 'Remove me.');
    const [word] = api.proposeDiff(editor, {
      oldText: 'draft',
      newText: 'text',
      id: 'mine',
    });
    expect(word).toMatchObject({ id: 'mine', change: 'replace' });
    const [block] = api.proposeDiff(editor, {
      edits: [{ type: 'deleteBlock', targetText: 'Remove me.' }],
      idPrefix: 'ai',
    });
    expect(block).toMatchObject({ id: 'ai-1', scope: 'block' });
    expect(api.acceptAll(editor)).toBe(2);
    expect(api.exportText(editor)).toBe('The text is ready.');

    api.proposeDiff(editor, {
      oldText: 'The text is ready.',
      newText: 'Done',
      scope: 'block',
      blockType: 'h1',
    });
    expect(api.getPendingSuggestions(editor)).toHaveLength(1);
    expect(api.rejectAll(editor)).toBe(1);
    expect(api.exportText(editor)).toBe('The text is ready.');
  });
});

describe('arguments of 0.5.0', () => {
  test('a selection on its own', async () => {
    const { editor, keys } = setup('One', 'Two');
    const selection = select(editor, keys[0]);
    select(editor, keys[1]);
    api.setLink(editor, 'https://example.com', selection);
    await flush();
    const [first, second] = jsonOf(editor);
    expect(first.children?.[0].type).toBe('link');
    expect(second.children?.[0].type).toBe('text');
    expect(hinted()).toContain('setLink(…, selection) is now');

    const words = select(editor, keys[1]);
    select(editor, keys[0]);
    expect(api.proposeSelectionEdit(editor, 'Zwei', words)).toMatchObject({
      oldText: 'Two',
      newText: 'Zwei',
    });
  });

  test('rows and columns, a prefix and a flag', async () => {
    const { editor, keys } = setup('One');
    select(editor, keys[0]);
    api.insertTable(editor, 2, 4);
    await flush();
    const table = jsonOf(editor).find(({ type }) => type === 'table');
    expect(table?.children).toHaveLength(2);
    expect(table?.children?.[0].children).toHaveLength(4);
    const [edit] = api.proposeEdits(
      editor,
      [{ type: 'delete', targetText: 'One' }],
      'mix'
    );
    expect(edit.id).toBe('mix-1');
    expect(api.openFind(editor, true)).toBe(false);
    expect(hinted()).toContain('openFind(editor, { replace: true })');
  });
});

test('a hint appears once, and never for the current names', () => {
  const { editor, keys } = setup('One');
  api.getBlockText(editor, keys[0]);
  api.proposeEdits(editor, [], { idPrefix: 'a' });
  api.setLink(editor, null);
  expect(hints).not.toHaveBeenCalled();
  api.readCodeSource(editor, keys[0]);
  api.readCodeSource(editor, keys[0]);
  expect(hints).toHaveBeenCalledTimes(1);
});

test('the types of 0.5.0 still describe the same values', () => {
  const edge: import('../src/index.ts').DropEdge = 'before';
  const block: import('../src/index.ts').EditorBlock = 'quote';
  const option: import('../src/index.ts').BlockOption = 'totals';
  const input: import('../src/index.ts').DiffInput = {
    oldText: 'a',
    newText: 'b',
  };
  const current: import('../src/index.ts').BlockId = block;
  expect([edge, option, current, input.oldText]).toHaveLength(4);
});
