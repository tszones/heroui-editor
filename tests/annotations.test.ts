import { expect, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  createEditor,
} from 'lexical';
import { parseOptions, toggleVote } from '../src/annotation-edit.ts';
import {
  $createFeedbackNode,
  $createRubyNode,
  FeedbackNode,
  RubyNode,
} from '../src/annotation-nodes.tsx';
import {
  type Poll,
  readFeedback,
  rubyLanguage,
  validOptions,
} from '../src/annotations.ts';
import { exportMarkdown } from '../src/document-io.ts';
import { insertValue } from '../src/insert-menu.tsx';

const poll: Poll = {
  kind: 'poll',
  text: 'Which draft?',
  options: ['Photo', 'Interview'],
  selected: ['Interview'],
};
function setup() {
  return createEditor({
    nodes: [RubyNode, FeedbackNode],
    onError(error) {
      throw error;
    },
  });
}

test('a poll keeps only distinct selections for existing answers', () => {
  expect(parseOptions('  Photo\r\n\nInterview  ')).toEqual(poll.options);
  for (const options of [
    ['only'],
    ['a', 'a'],
    ['a', ''],
    Array.from({ length: 13 }, (_, i) => String(i)),
  ])
    expect(validOptions(options)).toBe(false);
  expect(
    readFeedback({ ...poll, selected: ['removed', 'Interview', 'Interview'] })
  ).toEqual(poll);
  expect(toggleVote(poll, 'unknown')).toEqual(poll);
  expect(toggleVote(poll, 'Interview').selected).toEqual([]);
  expect(toggleVote(poll, 'Photo').selected).toEqual(['Photo', 'Interview']);
  expect(poll.selected).toEqual(['Interview']);
});

test('rejects malformed feedback from stored and imported documents', () => {
  for (const value of [
    null,
    {},
    { ...poll, text: '  ' },
    { ...poll, options: ['a', 1] },
    { ...poll, selected: null },
  ])
    expect(readFeedback(value)).toBeNull();
  for (const rating of [6, -1, 0.1, '5', NaN])
    expect(readFeedback({ kind: 'review', text: 'Notes', rating })).toBeNull();
});

test('serializes readings, ratings and answers and exports readable Markdown', () => {
  const editor = setup();
  editor.update(
    () => {
      $getRoot().append(
        $createParagraphNode().append($createRubyNode('東京', 'とうきょう')),
        $createFeedbackNode(poll),
        $createFeedbackNode({ kind: 'review', text: 'Good', rating: 4 })
      );
    },
    { discrete: true }
  );
  const target = setup();
  target.setEditorState(
    target.parseEditorState(JSON.stringify(editor.getEditorState()))
  );
  expect(target.getEditorState().toJSON()).toEqual(
    editor.getEditorState().toJSON()
  );
  const md = exportMarkdown(target);
  expect(md).toContain('東京');
  expect(md).toContain('- [x] Interview');
  expect(md).toContain('4/5 Good');
});

test('ruby replaces only the selected text and keeps its reading in JSON', async () => {
  const editor = setup();
  editor.update(
    () => {
      const text = $createTextNode('See 京都 today');
      $getRoot().append($createParagraphNode().append(text));
      text.select(4, 6);
    },
    { discrete: true }
  );
  const selection = editor.read(() => $getSelection()?.clone() ?? null);
  insertValue(
    editor,
    { action: 'ruby', selection },
    { kind: 'ruby', text: '京都', reading: 'きょうと' }
  );
  await Promise.resolve();
  expect(editor.read(() => $getRoot().getTextContent())).toBe('See 京都 today');
  expect(JSON.stringify(editor.getEditorState())).toContain('きょうと');
});

test('a reading in kana or bopomofo says which language the word is in', () => {
  expect(rubyLanguage('とうきょう')).toBe('ja');
  expect(rubyLanguage('トウキョウ')).toBe('ja');
  expect(rubyLanguage('ㄊㄞˊ')).toBe('zh-TW');
  // Pinyin and other Latin readings do not tell.
  expect(rubyLanguage('jīng')).toBeUndefined();
});
