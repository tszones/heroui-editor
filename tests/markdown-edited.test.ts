import { describe, expect, test } from 'bun:test';
import { $createTextNode, $getRoot, $isElementNode } from 'lexical';
import { importMarkdown } from '../src/document-io.ts';
import { exportEditedMarkdown } from '../src/markdown-edited.ts';
import { editor, guide, paragraph, save } from './support/markdown-file.ts';

describe('a file that is opened and saved', () => {
  test.each([
    ['a guide with a bit of everything', guide],
    ['Windows line ends', guide.replaceAll('\n', '\r\n')],
    ['both kinds of line ends', guide.replace('\n\n', '\r\n\r\n')],
    ['no line end at the end', guide.trimEnd()],
    ['empty lines around it', `\n\n${guide}\n\n\n`],
    ['a mark for the encoding', `\uFEFF# Title\n\ntext\n`],
    ['only settings', '---\ntitle: a\n---\n'],
    ['TOML settings', '+++\ntitle = "a"\n+++\n* text\n'],
    ['only address lines', '[a]: https://example.com\n'],
    ['nothing', ''],
    ['two dividers, which are not settings', '---\n\ntext\n\n---\n'],
  ])('%s', (_, source) => {
    expect(save(source)).toBe(source);
  });

  test('settings shown as text', () => {
    importMarkdown(editor, guide);
    expect(exportEditedMarkdown(editor, guide)).toBe(guide);
  });
});

const page = `# Title
Text right below it.

* a
* b

A paragraph with _marks_
over two lines.


Last   one.
`;

describe('blocks that are moved, added, deleted and joined', () => {
  test('a moved block keeps its text', () => {
    const saved = save(page, (blocks) => blocks[1].insertBefore(blocks[3]));
    expect(saved).toBe(
      '# Title\n\nA paragraph with _marks_\nover two lines.\n\nText right below it.\n\n* a\n* b\n\nLast   one.\n'
    );
  });
  test('a new block', () => {
    const saved = save(page, (blocks) =>
      blocks[2].insertAfter(paragraph('New.'))
    );
    expect(saved).toBe(page.replace('* b\n', '* b\n\nNew.\n'));
  });
  test('a deleted block takes its empty line along', () => {
    const saved = save(page, (blocks) => blocks[2].remove());
    expect(saved).toBe(page.replace('* a\n* b\n\n', ''));
  });
  test('two paragraphs joined', () => {
    const saved = save(page, (blocks) => {
      const [, , , first, second] = blocks;
      if ($isElementNode(first) && $isElementNode(second)) {
        first.append($createTextNode(' '), ...second.getChildren());
        second.remove();
      }
    });
    expect(saved).toBe(
      page.replace('two lines.\n\n\nLast   one.', 'two lines. Last   one.')
    );
  });
  test('everything deleted, and a document for an empty file', () => {
    expect(save(page, (blocks) => blocks.map((block) => block.remove()))).toBe(
      '\n'
    );
    expect(save('', () => $getRoot().append(paragraph('New.')))).toBe('New.\n');
  });
  test('address lines and settings stay when the text around them goes', () => {
    const saved = save(guide, (blocks) => {
      for (const block of blocks) block.remove();
      $getRoot().append(paragraph('New.'));
    });
    expect(saved).toStartWith('---\ntitle: "Setup"   # shown in the menu\n');
    expect(saved).toContain('\nNew.\n');
    expect(saved).toContain('[docs]: ./docs/index.md  "The docs"\n');
    expect(saved).toEndWith('[unused]: https://example.com\n\n');
  });
});
