import { describe, expect, test } from 'bun:test';
import { $createListItemNode, $isListNode } from '@lexical/list';
import { $isTableNode } from '@lexical/table';
import { $createTextNode, type LexicalNode } from 'lexical';
import { importMarkdown } from '../src/document-io.ts';
import { exportEditedMarkdown } from '../src/markdown-edited.ts';
import { editor, guide, save, swap } from './support/markdown-file.ts';

const list = '* one\n* two\n    * inside\n* three\n';
const table = `| Name   | Size |
|--------|-----:|
| 名前    |    1 |
| b      |   20 |
`;

describe('only what changed is written again', () => {
  const words: [string, string, [string, string], [string, string]][] = [
    [
      'a word',
      guide,
      ['second line', 'next line'],
      ['second line', 'next line'],
    ],
    [
      'a word beside a reference link',
      guide,
      ['A line', 'One line'],
      ['A line', 'One line'],
    ],
    ['Chinese', guide, ['第二行', '下一行'], ['第二行', '下一行']],
    ['code', guide, ['const a', 'const b'], ['const a', 'const b']],
    ['HTML', guide, ['More', 'Less'], ['More', 'Less']],
    ['a list entry', guide, ['inside', 'within'], ['inside', 'within']],
    ['a repeated number', guide, ['third', '3rd'], ['1. third', '1. 3rd']],
    [
      'a wide table cell',
      table,
      ['名前', '名'],
      ['| 名前    |', '| 名      |'],
    ],
    [
      'a longer table cell',
      table,
      ['b', 'longer name'],
      ['| b      |', '| longer name |'],
    ],
    ['a cell on the right', table, ['20', '3'], ['|   20 |', '|   3  |']],
  ];
  test.each(words)('%s', (_, source, [from, to], [old, now]) => {
    expect(save(source, swap(from, to))).toBe(source.replace(old, now));
  });

  test('the settings shown as text', () => {
    importMarkdown(editor, guide);
    editor.update(swap('Setup', 'Install'), { discrete: true });
    expect(exportEditedMarkdown(editor, guide)).toBe(
      guide.replace('Setup', 'Install')
    );
  });

  test('a new list entry looks like the others', () => {
    const saved = save(list, ([block]) => {
      if ($isListNode(block))
        block.append($createListItemNode().append($createTextNode('four')));
    });
    expect(saved).toBe(`${list}* four\n`);
  });

  test('a new entry in a loose and in a numbered list', () => {
    const add = (blocks: LexicalNode[]) => {
      const [block] = blocks;
      if ($isListNode(block))
        block
          .getFirstChildOrThrow()
          .insertAfter($createListItemNode().append($createTextNode('new')));
    };
    expect(save('+ a\n\n+ b\n', add)).toBe('+ a\n\n+ new\n\n+ b\n');
    expect(save('1. a\n2. b\n3. c\n', add)).toBe('1. a\n2. new\n3. b\n4. c\n');
    expect(save('1. a\n1. b\n', add)).toBe('1. a\n1. new\n1. b\n');
  });

  test('a moved table row', () => {
    const saved = save(table, ([block]) => {
      if (!$isTableNode(block)) return;
      const row = block.getLastChildOrThrow();
      row.getPreviousSibling()?.insertBefore(row);
    });
    const [head, line, first, second] = table.trimEnd().split('\n');
    expect(saved).toBe(`${[head, line, second, first].join('\n')}\n`);
  });
});
