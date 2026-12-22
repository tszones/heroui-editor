/**
 * Real Quill documents published by other projects, kept as test input only.
 * Each one names its source and license.
 */
type Op = { insert: unknown; attributes?: Record<string, unknown> };

/** https://github.com/WindRunnerMax/BlockKit, MIT, (c) 2024 Czy. */
export const blockKit: Op[] = [
  { insert: '标题' },
  {
    insert: '\n',
    attributes: { header: 1 },
  },
  { insert: '首行' },
  {
    insert: '加粗',
    attributes: { bold: true },
  },
  { insert: '、' },
  {
    insert: '斜体',
    attributes: { italic: true },
  },
  { insert: '、' },
  {
    insert: '下划线',
    attributes: { underline: true },
  },
  { insert: '、' },
  {
    insert: '组合',
    attributes: { underline: true, italic: true, bold: true },
  },
  { insert: '\n代码块' },
  {
    insert: '\n',
    attributes: { header: 2 },
  },
  { insert: 'const a = "Hello World";' },
  {
    insert: '\n',
    attributes: { 'code-block': 'plain' },
  },
  { insert: 'console.log(a);' },
  {
    insert: '\n',
    attributes: { 'code-block': 'plain' },
  },
  { insert: '图片' },
  {
    insert: '\n',
    attributes: { header: 2 },
  },
  {
    insert: {
      image:
        'data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs=',
    },
  },
  { insert: '\n' },
  { insert: '\n' },
];

/** https://github.com/tevinch/offering-help, MIT, (c) 2026 Tevinch. */
export const chapter: { ops: Op[] } = {
  ops: [
    { insert: 'Chapter 1: Café' },
    { insert: '\n', attributes: { header: 1 } },
    { insert: 'A ' },
    { insert: 'bold', attributes: { bold: true } },
    { insert: ', ' },
    { insert: 'gentle', attributes: { italic: true } },
    { insert: ' and ' },
    {
      insert: 'both',
      attributes: { bold: true, italic: true, underline: true },
    },
    { insert: ' word. ' },
    { insert: 'Guide', attributes: { link: 'https://quilljs.com/docs/delta' } },
    {
      insert:
        '.\nLiteral *stars*, [brackets], # tags, <html> & Unicode 中文.\n\n',
    },
    { insert: 'First task' },
    { insert: '\n', attributes: { list: 'bullet' } },
    { insert: 'Read the draft' },
    { insert: '\n', attributes: { list: 'ordered', indent: 1 } },
    { insert: 'Check the ending' },
    { insert: '\n', attributes: { list: 'ordered', indent: 1 } },
    { insert: 'Keep the note' },
    { insert: '\n', attributes: { list: 'bullet', indent: 1 } },
    { insert: 'Second task' },
    { insert: '\n', attributes: { list: 'bullet' } },
    { insert: 'Publish the chapter' },
    { insert: '\n', attributes: { list: 'ordered' } },
    { insert: 'Save a copy' },
    { insert: '\n', attributes: { list: 'ordered' } },
    { insert: 'Done.\n' },
  ],
};

/** https://github.com/machindo/superscript, MIT, (c) 2025 Justin Paul Silva. */
export const superscript: { ops: Op[] } = {
  ops: [
    { insert: 'Script Title' },
    { attributes: { frontmatter: 'true' }, insert: '\n' },
    { insert: 'by The Author' },
    { attributes: { frontmatter: 'true' }, insert: '\n\n' },
    { insert: 'issue: 1' },
    { attributes: { frontmatter: 'true' }, insert: '\n\n' },
    { insert: 'PAGE 1' },
    { attributes: { count: '1', header: 1 }, insert: '\n' },
    { insert: '\nPanel 1' },
    { attributes: { count: '1', header: 2 }, insert: '\n' },
    {
      insert:
        'Panel description. Something profound and unexpected should happen here.\n',
    },
    { insert: '\nCharacter:' },
    { attributes: { count: '1', header: 3 }, insert: '\n' },
    { insert: '  Sup?' },
    { attributes: { blockquote: true }, insert: '\n' },
    { insert: '\n' },
  ],
};

/** https://github.com/slab/quill, docs/delta, BSD-3-Clause, (c) Slab. */
export const quillDocs: { ops: Op[] } = {
  ops: [
    { insert: 'The Two Towers' },
    { insert: '\n', attributes: { header: 1 } },
    { insert: 'Aragorn sped on up the hill.\n' },
  ],
};
