import { expect, test } from 'bun:test';
import { renderDocumentHtml } from '../src/reader.tsx';

type Json = Record<string, unknown>;

const text = (words: string) => ({
  type: 'text',
  version: 1,
  text: words,
  mode: 'normal',
  format: 0,
  style: 'color: red',
  detail: 0,
});
const block = (type: string, children: object[], more: Json = {}) => ({
  type,
  version: 1,
  format: '',
  indent: 0,
  direction: null,
  ...more,
  children,
});
const mark = (role: string, words: string) =>
  block('heroui-suggestion-mark', [text(words)], {
    id: 'one',
    change: 'replace',
    scope: 'text',
    role,
  });
const numbers = (words: string, start: number) =>
  block('list', [block('listitem', [text(words)], { value: 1 })], {
    listType: 'number',
    start,
    tag: 'ol',
  });
const pending = (blockType: string) =>
  block('heroui-suggestion-block', [text('new')], {
    id: 'two',
    change: 'insert',
    blockType,
  });

/** Text, lists and links that are put together again without the suggestions. */
const reviewed = {
  root: block('root', [
    block('paragraph', [
      text('a'),
      mark('insert', 'b'),
      mark('delete', 'c'),
      text('d'),
      block('link', [text('e')], { url: 'https://example.com' }),
    ]),
    numbers('one', 3),
    pending('number'),
    numbers('two', 1),
    pending('h2'),
  ]),
};

const odd: unknown[] = [
  { toString: 1 },
  [{ toString: 1 }],
  null,
  [],
  {},
  '',
  'x',
  -1,
  true,
];

/** Every field of the document, however deep, as something to set. */
function* fields(node: Json): Generator<[Json, string]> {
  for (const [name, value] of Object.entries(node)) {
    yield [node, name];
    if (value && typeof value === 'object') yield* fields(value as Json);
  }
}

test('a reader never throws, whatever one field of a document holds', () => {
  const failed = new Set<string>();
  for (const [node, name] of [...fields(reviewed)]) {
    const saved = node[name];
    for (const value of odd)
      for (const mode of ['final', 'baseline'] as const) {
        node[name] = value;
        try {
          renderDocumentHtml(reviewed as never, { pending: mode });
        } catch {
          failed.add(`${node.type}.${name}`);
        }
      }
    node[name] = saved;
  }
  expect([...failed]).toEqual([]);
  expect(renderDocumentHtml(reviewed as never)).toContain('abd');
});
