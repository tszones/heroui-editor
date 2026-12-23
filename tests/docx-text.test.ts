import { describe, expect, test } from 'bun:test';
import { type DocxOptions, fromDocx } from '../src/docx.ts';
import {
  type DocxParts,
  docx,
  item,
  level,
  p,
  r,
  style,
  styled,
} from './docx-files.ts';
import { outline } from './migrate-helpers.ts';

const read = (parts: DocxParts | string, options?: DocxOptions) =>
  fromDocx(docx(parts), options);
const lines = async (parts: DocxParts | string) =>
  outline((await read(parts)).state).split('\n');
/** The text nodes of the first block. */
const words = async (parts: DocxParts | string) => {
  const { state } = await read(parts);
  const [first] = JSON.parse(JSON.stringify(state.root)).children;
  return first.children;
};

const styles = [
  style('a', 'Normal', '<w:rPr><w:sz w:val="21"/></w:rPr>').replace(
    'w:styleId',
    'w:default="1" w:styleId'
  ),
  style(
    '1',
    'heading 1',
    '<w:rPr><w:b/><w:color w:val="2F5496"/><w:sz w:val="44"/></w:rPr>'
  ),
  style('mine', 'My chapter', '<w:basedOn w:val="1"/>'),
  style('t', 'Title'),
  style('q', 'Quote'),
  style('code', 'HTML Preformatted'),
  style('toc1', 'toc 1'),
  style('ListParagraph', 'List Paragraph'),
  style(
    'link',
    'Hyperlink',
    '<w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr>',
    'character'
  ),
].join('');

test('headings come from styles, whatever they are called, and outline levels', async () => {
  const body =
    styled('t', '年度报告') +
    styled('1', 'One') +
    styled('mine', 'Two') +
    p(r('Three'), '<w:outlineLvl w:val="2"/>') +
    p(r('Text'), '<w:outlineLvl w:val="9"/>');
  expect(await lines({ body, styles })).toEqual([
    'h1{年度报告}',
    'h1{One}',
    'h1{Two}',
    'h3{Three}',
    'p{Text}',
  ]);
});

test('a heading looks like the headings of the page', async () => {
  const [text] = await words({ body: styled('1', 'One'), styles });
  expect(text).toMatchObject({ format: 0, style: '' });
});

test('marks, colors of the theme and sizes that differ from the body', async () => {
  const body =
    p(
      r('plain ') +
        r('bold', '<w:b/>') +
        r('off', '<w:b w:val="0"/>') +
        r('red', '<w:color w:val="C00000"/>') +
        r('pen', '<w:highlight w:val="yellow"/>') +
        r('pale', '<w:shd w:val="clear" w:fill="D9EAD3"/>') +
        r('gray', '<w:shd w:val="clear" w:fill="EEEEEE"/>') +
        r('big', '<w:sz w:val="42"/>') +
        r('black', '<w:color w:val="000000"/>') +
        r('x', '<w:vertAlign w:val="superscript"/>')
    ) + p(r('A longer paragraph that sets the usual size.'));
  const found = await words({ body, styles });
  expect(
    found.map(({ text, format, style }: Record<string, unknown>) => [
      text,
      format,
      style,
    ])
  ).toEqual([
    ['plain ', 0, ''],
    ['bold', 1, ''],
    ['off', 0, ''],
    ['red', 0, 'color: var(--danger-soft-foreground);'],
    [
      'pen',
      0,
      'background-color: color-mix(in oklab, var(--warning) 36%, transparent);',
    ],
    [
      'pale',
      0,
      'background-color: color-mix(in oklab, var(--success) 36%, transparent);',
    ],
    ['gray', 0, ''],
    ['big', 0, 'font-size: 2em;'],
    ['black', 0, ''],
    ['x', 64, ''],
  ]);
});

test('alignment is kept, but not when all text is justified', async () => {
  const both = '<w:jc w:val="both"/>';
  const body =
    p(r('a'), both) +
    p(r('b'), '<w:jc w:val="center"/>') +
    p(r('c'), '<w:jc w:val="right"/>');
  const justified = styles.replace(
    '<w:name w:val="Normal"/>',
    `<w:name w:val="Normal"/><w:pPr>${both}</w:pPr>`
  );
  const formats = async (parts: DocxParts) =>
    JSON.parse(JSON.stringify((await read(parts)).state.root)).children.map(
      ({ format }: { format: string }) => format
    );
  expect(await formats({ body, styles })).toEqual([
    'justify',
    'center',
    'right',
  ]);
  expect(await formats({ body, styles: justified })).toEqual([
    '',
    'center',
    'right',
  ]);
});

test('quotes and code join their lines', async () => {
  const body =
    styled('q', 'One') +
    styled('q', 'Two') +
    p('') +
    styled('code', 'if (a) {') +
    styled('code', '  b();') +
    styled('code', '}') +
    p(r('npm i', '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>'));
  expect(await lines({ body, styles })).toEqual([
    'quote{One/Two}',
    'p{}',
    'code{if (a) {/  b();/}/npm i}',
  ]);
});

test('the style for code in the font of the text is a form, not code', async () => {
  const font = (name: string) => `<w:rFonts w:ascii="${name}"/>`;
  const line = (name: string) =>
    p(r('□ 是 □ 否', font(name)), '<w:pStyle w:val="code"/>');
  expect(
    await lines({ body: line('仿宋_GB2312') + line('Consolas'), styles })
  ).toEqual(['p{□ 是 □ 否}', 'code{□ 是 □ 否}']);
  expect(await lines({ body: p(r('a')) + styled('code', ''), styles })).toEqual(
    ['p{a}']
  );
});

test('links work as elements and as fields', async () => {
  const field = (type: string) =>
    `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`;
  const body = p(
    `<w:hyperlink r:id="l1">${r('one', '<w:rStyle w:val="link"/>')}</w:hyperlink>` +
      r(' ') +
      field('begin') +
      '<w:r><w:instrText xml:space="preserve"> HYPERLINK "https://b.example/" \\o "Tip" </w:instrText></w:r>' +
      field('separate') +
      r('two') +
      field('end') +
      `<w:hyperlink r:id="l2">${r(' bad')}</w:hyperlink>`
  );
  const parts: DocxParts = {
    body,
    styles,
    relations: [
      ['l1', 'hyperlink', 'https://a.example/', true],
      ['l2', 'hyperlink', 'javascript:alert(1)', true],
    ],
  };
  expect(await lines(parts)).toEqual([
    'p{[one](https://a.example/) [two](https://b.example/) bad}',
  ]);
  const { notes } = await read(parts);
  expect(notes).toMatchObject([
    { feature: 'link', result: 'removed', value: 'javascript:alert(1)' },
  ]);
});

test('a page break is a line, a drawn line is one too, and blank lines are few', async () => {
  const body =
    p('') +
    p(r('a')) +
    p('<w:r><w:br w:type="page"/></w:r>') +
    p(r('b')) +
    p('') +
    p('') +
    p('') +
    p(r('c')) +
    p('', '<w:pBdr><w:bottom w:val="single"/></w:pBdr>') +
    p(r('d')) +
    p('');
  expect(await lines(body)).toEqual([
    'p{a}',
    'horizontalrule{}',
    'p{b}',
    'p{}',
    'p{c}',
    'horizontalrule{}',
    'p{d}',
  ]);
});

test('the contents list and hidden text are left out and reported', async () => {
  const body =
    styled('toc1', 'Chapter\t3') + p(r('seen') + r('hidden', '<w:vanish/>'));
  const { state, notes } = await read({ body, styles });
  expect(outline(state)).toBe('p{seen}');
  expect(notes.map(({ feature, value }) => [feature, value])).toEqual([
    ['table-of-contents', 'Chapter\t3'],
    ['hidden-text', 'hidden'],
  ]);
});

test('a contents list without a known style is found by its field', async () => {
  const mark = (type: string) =>
    `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`;
  const start =
    mark('begin') +
    '<w:r><w:instrText> TOC \\o "1-3" </w:instrText></w:r>' +
    mark('separate');
  const list = p(start + r('One 3')) + p(r('Two 5'));
  const { state, notes } = await read({
    body: list + p(mark('end')) + p(r('text')),
    styles,
  });
  expect(outline(state)).toBe('p{text}');
  expect(notes.map(({ feature }) => feature)).toEqual(['table-of-contents']);
  // Never closed: only what comes before the next heading is left out.
  expect(
    await lines({ body: list + styled('1', 'Two') + p(r('text')), styles })
  ).toEqual(['h1{Two}', 'p{text}']);
});

test('letters of symbol fonts and reading aids become ordinary text', async () => {
  const ruby = `<w:r><w:ruby><w:rt>${r('かんじ')}</w:rt><w:rubyBase>${r('漢字')}</w:rubyBase></w:ruby></w:r>`;
  const body = p(
    '<w:r><w:sym w:font="Wingdings" w:char="F0E0"/><w:sym w:font="Symbol" w:char="F061"/><w:sym w:font="Wingdings 2" w:char="00A3"/></w:r>' +
      ruby
  );
  expect(await lines(body)).toEqual(['p{→α☐漢字（かんじ）}']);
});

const numbering = `
<w:abstractNum w:abstractNumId="0">${level(0, 'decimal', '%1.')}${level(1, 'lowerLetter', '%2)')}${level(2, 'bullet', '•')}</w:abstractNum>
<w:abstractNum w:abstractNumId="1">${level(0, 'chineseCountingThousand', '第%1章', '<w:pStyle w:val="1"/>')}${level(1, 'decimal', '%1.%2', '<w:isLgl/>')}</w:abstractNum>
<w:abstractNum w:abstractNumId="2">${level(0, 'bullet', '☐')}</w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
<w:num w:numId="2"><w:abstractNumId w:val="0"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="5"/></w:lvlOverride></w:num>
<w:num w:numId="3"><w:abstractNumId w:val="1"/></w:num>
<w:num w:numId="4"><w:abstractNumId w:val="2"/></w:num>`;

describe('lists of a Word document', () => {
  test('levels nest, and a list goes on after other text', async () => {
    const body =
      item(1, 0, 'one') +
      item(1, 1, 'a') +
      item(1, 2, 'dot') +
      item(1, 0, 'two') +
      p(r('between')) +
      item(1, 0, 'three') +
      p(r('end')) +
      item(2, 0, 'five');
    const { state } = await read({ body, numbering });
    expect(outline(state).split('\n')).toEqual([
      '<number (one)(<number (a)(<bullet (dot)>)>)(two)>',
      'p{between}',
      '<number:3 (three)>',
      'p{end}',
      '<number:5 (five)>',
    ]);
    expect(JSON.stringify(state)).toContain('"$":{"numbering":"a"}');
  });

  test('two numbered lists in a row keep their own numbers', async () => {
    const body = item(1, 0, 'one') + item(2, 0, 'five');
    expect(await lines({ body, numbering })).toEqual([
      '<number (one)>',
      'p{}',
      '<number:5 (five)>',
    ]);
  });

  test('a paragraph that lines up with an item belongs to it', async () => {
    const own = '<w:ind w:left="720" w:hanging="360"/>';
    const number = '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>';
    const body =
      p(r('one'), number + own) +
      p(r('more'), '<w:ind w:left="720"/>') +
      p(r('two'), number + own) +
      p(r('text'));
    expect(await lines({ body, numbering })).toEqual([
      '<number (one/more)(two)>',
      'p{text}',
    ]);
  });

  test('the number of a heading is written into its text', async () => {
    const numbered = '<w:numPr><w:numId w:val="3"/></w:numPr>';
    const body =
      p(r('总则'), '<w:pStyle w:val="1"/>' + numbered) +
      p(
        r('范围'),
        '<w:outlineLvl w:val="1"/><w:numPr><w:ilvl w:val="1"/><w:numId w:val="3"/></w:numPr>'
      ) +
      p(r('附则'), '<w:pStyle w:val="1"/>' + numbered);
    expect(await lines({ body, numbering, styles })).toEqual([
      'h1{第一章 总则}',
      'h2{1.1 范围}',
      'h1{第二章 附则}',
    ]);
  });

  test('boxes become a check list', async () => {
    const box = (on: number) =>
      `<w:sdt><w:sdtPr><w14:checkbox><w14:checked w14:val="${on}"/></w14:checkbox></w:sdtPr><w:sdtContent>${r(on ? '☒' : '☐')}</w:sdtContent></w:sdt>`;
    const body =
      p(box(1) + r(' done', '<w:strike/>')) +
      p(box(0) + r(' open')) +
      p(r('Yes ') + box(1) + r(' No ') + box(0)) +
      item(4, 0, 'from a bullet');
    expect(await lines({ body, numbering })).toEqual([
      '<check (x done)(open)>',
      'p{Yes ☑ No ☐}',
      '<check (from a bullet)>',
    ]);
  });
});

test('a whole paragraph in a heading style is text, with its number', async () => {
  const clause = 'The supplier delivers. '.repeat(10).trim();
  const number = '<w:numPr><w:ilvl w:val="1"/><w:numId w:val="1"/></w:numPr>';
  const body = p(r(clause), '<w:pStyle w:val="1"/>' + number);
  const [line] = await lines({ body, styles, numbering });
  expect(line).toStartWith('p{');
  expect(line).toEndWith(` ${clause}}`);
});
