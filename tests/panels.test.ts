import { describe, expect, test } from 'bun:test';
import { LinkNode } from '@lexical/link';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
} from 'lexical';
import { stackCards } from '../src/comment-stack.ts';
import { readCommentThread } from '../src/comment-types.ts';
import { $findResults } from '../src/find-excerpt.ts';
import { $findText } from '../src/find-text.ts';

function editorWith(...parts: string[]) {
  const editor = createEditor({
    nodes: [LinkNode],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      const line = $createParagraphNode();
      for (const [index, part] of parts.entries()) {
        const text = $createTextNode(part);
        line.append(index % 2 ? text.toggleFormat('bold') : text);
      }
      $getRoot().append(line);
    },
    { discrete: true }
  );
  return editor;
}

const count = (text: string, query: string) =>
  editorWith(text).read(
    () => $findText({ text: query, matchCase: false, wholeWord: true }).length
  );

describe('whole words', () => {
  test('stops at letters, digits and underscores', () => {
    expect(count('art, cart, art_1, (art) Art', 'art')).toBe(3);
    expect(count('naïve naïvely', 'naïve')).toBe(1);
  });
  test('punctuation in the query is not a word edge', () => {
    expect(count('use c++ or c++11', 'c++')).toBe(2);
  });
  test('text without spaces is still found', () => {
    expect(count('港口比城市醒得早，港口', '港口')).toBe(2);
    expect(count('用Editor写 Editors', 'editor')).toBe(1);
  });
});

test('a result carries the words around the match across formatting', () => {
  const editor = editorWith(
    'a long start of the sentence and the har',
    'bor',
    ' wall'
  );
  const [result] = editor.read(() =>
    $findResults($findText({ text: 'harbor', matchCase: false }), 10)
  );
  expect(result.match).toBe('harbor');
  expect(result.after).toBe(' wall');
  expect(result.before).toStartWith('…');
  expect(result.before).toEndWith('and the ');
});

describe('cards in the margin', () => {
  const items = [
    { id: 'a', top: 100, height: 80 },
    { id: 'b', top: 120, height: 80 },
    { id: 'c', top: 130, height: 80 },
  ];
  const tops = (active: string | null, limit = 1000) => [
    ...stackCards(items, active, limit).values(),
  ];

  test('never overlap and keep their order', () => {
    expect(tops(null)).toEqual([100, 188, 276]);
  });
  test('the open card is level with its words', () => {
    expect(tops('b')).toEqual([32, 120, 208]);
  });
  test('move down together when nothing fits above', () => {
    expect(tops('c')).toEqual([0, 88, 176]);
  });
  test('stay inside the document', () => {
    expect(tops(null, 300)).toEqual([44, 132, 220]);
  });
});

test('a resolved thread survives saving, broken data does not', () => {
  const thread = {
    id: 't',
    quote: 'q',
    createdAt: '2026-12-22',
    comments: [{ id: 'c', author: 'Mina', content: 'x', timestamp: 'now' }],
  };
  const resolved = { author: 'Leo', timestamp: 'later' };
  expect(readCommentThread({ ...thread, resolved })?.resolved).toEqual(
    resolved
  );
  expect(readCommentThread({ ...thread, resolved: true })).toEqual(thread);
});
