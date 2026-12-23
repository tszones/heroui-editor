import { describe, expect, test } from 'bun:test';
import { pathInFile } from '../src/sanitize-links.ts';
import { createConverter } from './support/headless-editor.ts';

const convert = createConverter();

describe('Markdown as other tools write it', () => {
  test.each([
    [
      'a title over a line',
      'Title\n===\n\nPart\n---\n\ntext',
      '# Title\n\n## Part\n\ntext',
    ],
    ['marks in such a title', 'A *b*\n---', '## A *b*'],
    ['a divider below two lines', 'one\ntwo\n---', 'one\ntwo\n\n---'],
    ['dividers', '***\n\n_____\n\n-----', '---\n\n---\n\n---'],
    [
      'a table without outer bars',
      'a | b\n--- | :-:\n1 | 2\n\nend',
      '| a | b |\n| --- | :-: |\n| 1 | 2 |\n\nend',
    ],
    [
      'a table row that ends early',
      '| a | b |\n| --- | --- |\n| 1 |',
      '| a | b |\n| --- | --- |\n| 1 |  |',
    ],
    [
      'a space before the language',
      '``` yaml\na: 1\n```',
      '```yaml\na: 1\n```',
    ],
    ['a formula on its own lines', '$$\na_1\n+ b\n$$', '$$a_1 + b$$'],
    ['a formula nobody closed', '$$\na\n\ntext', '\\$$\na\n\ntext'],
    ['a link to a file', '[a](docs/b.md#c)', '[a](./docs/b.md#c)'],
    ['a picture beside the file', '![a](img/b.png)', '![a](./img/b.png)'],
  ])('%s', (_, source, written) => {
    expect(convert.markdown(source)).toBe(written);
  });

  test.each([
    ['text over dashes', 'a\n---'],
    ['text that looks like a table', 'a | b\n--- | ---\n1 | 2'],
  ])('%s that somebody typed stays text', (_, text) => {
    const lines = text
      .split('\n')
      .flatMap((line, index) => [
        ...(index ? [{ type: 'linebreak', version: 1 }] : []),
        { type: 'text', version: 1, text: line },
      ]);
    const { before, after } = convert({
      root: {
        type: 'root',
        version: 1,
        children: [{ type: 'paragraph', version: 1, children: lines }],
      },
    });
    expect(after).toBe(before);
  });
});

test.each([
  ['docs/setup.md', './docs/setup.md'],
  ['README.md', './README.md'],
  ['v1.2/notes', './v1.2/notes'],
  ['../a.md', '../a.md'],
  ['/a', '/a'],
  ['#part', '#part'],
  ['example.com/docs', 'example.com/docs'],
  ['www.example.md', 'www.example.md'],
  ['https://example.com', 'https://example.com'],
  ['mailto:a@example.com', 'mailto:a@example.com'],
  ['javascript:alert(1)', 'javascript:alert(1)'],
])('the address %s in a file', (address, path) => {
  expect(pathInFile(address)).toBe(path);
});
