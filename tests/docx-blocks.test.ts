import { describe, expect, test } from 'bun:test';
import { type DocxOptions, fromDocx } from '../src/docx.ts';
import {
  cell,
  type DocxParts,
  docx,
  p,
  picture,
  png,
  r,
  spacer,
  style,
} from './docx-files.ts';
import { outline } from './migrate-helpers.ts';

type Json = Record<string, unknown> & { children: Json[] };

const read = (parts: DocxParts | string, options?: DocxOptions) =>
  fromDocx(docx(parts), options);
const blocks = async (parts: DocxParts | string, options?: DocxOptions) => {
  const { state } = await read(parts, options);
  return JSON.parse(JSON.stringify(state.root)).children as Json[];
};
const show = async (parts: DocxParts | string, options?: DocxOptions) =>
  outline((await read(parts, options)).state).split('\n');

const grid = (...widths: number[]) =>
  `<w:tblGrid>${widths.map((width) => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>`;
const row = (cells: string, properties = '') =>
  `<w:tr>${properties ? `<w:trPr>${properties}</w:trPr>` : ''}${cells}</w:tr>`;

describe('tables of a Word document', () => {
  test('merged cells, a header, fills and column widths', async () => {
    const down = (value = '') =>
      `<w:vMerge${value ? ` w:val="${value}"` : ''}/>`;
    const body = `<w:tbl><w:tblPr/>${grid(3000, 1500, 4500)}${row(
      cell(p(r('H'))) + cell(p(r('wide')), '<w:gridSpan w:val="2"/>'),
      '<w:tblHeader/>'
    )}${row(
      cell(p(r('tall')), down('restart')) +
        cell(p(r('1')), '<w:shd w:val="clear" w:fill="FFFF00"/>') +
        cell(p(r('2')), '<w:vAlign w:val="center"/>')
    )}${row(cell(p(''), down()) + cell(p(r('3'))) + cell(p(r('4'))))}</w:tbl>${p('')}`;
    expect(await show(body)).toEqual([
      'table{|p{H}|2x1 p{wide}||1x2 p{tall}|p{1}|p{2}||p{3}|p{4}|}',
    ]);
    const [table] = await blocks(body);
    expect(table.colWidths).toEqual([200, 100, 300]);
    const [header, second] = table.children;
    expect(header.children.map(({ headerState }) => headerState)).toEqual([
      1, 1,
    ]);
    expect(second.children[1].backgroundColor).toBe('#ffff00');
    expect(second.children[2].verticalAlign).toBe('middle');
  });

  test('even columns share the page, and a small table stays small', async () => {
    const table = (width: number) =>
      `<w:tbl>${grid(width, width)}${row(cell(p(r('a'))) + cell(p(r('b'))))}</w:tbl>`;
    const [full] = await blocks(table(4500));
    const [small] = await blocks(table(1500));
    expect(full.colWidths).toBeUndefined();
    expect(small).toMatchObject({
      colWidths: [100, 100],
      $: { blockOptions: { fitContent: true } },
    });
  });

  test('a cell keeps lists, tables and more than one paragraph', async () => {
    const inner = `<w:tbl>${grid(1000)}${row(cell(p(r('in'))))}</w:tbl>`;
    const body = `<w:tbl>${grid(9000)}${row(cell(p(r('a')) + p(r('b')) + inner + p('')))}</w:tbl>`;
    expect(await show(body)).toEqual(['table{|p{a}p{b}table{|p{in}|}|}']);
  });
});

test('a box drawn as a table with one cell is a callout, a quote or code', async () => {
  const box = (inside: string, properties = '') =>
    `<w:tbl>${grid(9000)}${row(cell(inside, properties))}</w:tbl>${p('')}`;
  const line = (side: string) =>
    `<w:tcBorders><w:${side} w:val="single"/></w:tcBorders>`;
  const mono = '<w:rFonts w:ascii="Consolas"/>';
  const body =
    box(p(r('Careful')) + p(r('now')), '<w:shd w:fill="FFF2CC"/>') +
    box(p(r('One')) + p(r('Two')), line('left')) +
    box(p(r('a()', mono)) + p(r('b()', mono))) +
    box(p(r('Card')));
  expect(await show(body)).toEqual([
    'warning{p{Careful}p{now}}',
    'quote{One/Two}',
    'code{a()/b()}',
    'table{|p{Card}|}',
  ]);
});

describe('pictures of a Word document', () => {
  const styles = style('c', 'caption');
  const image: DocxParts = {
    body:
      p(picture('i1', 301, 150, 'A cat')) +
      p(r('图 1 猫'), '<w:pStyle w:val="c"/>'),
    styles,
    relations: [['i1', 'image', 'media/cat.jpeg']],
    // The name says JPEG. The file is a PNG.
    files: { 'word/media/cat.jpeg': png },
  };

  test('stay in the document, with size, text and caption', async () => {
    const [cat, ...rest] = await blocks(image);
    expect(rest).toEqual([]);
    expect(cat).toMatchObject({
      type: 'image',
      altText: 'A cat',
      displayWidth: 50,
    });
    expect(cat.src).toStartWith('data:image/png;base64,iVBOR');
    expect(JSON.stringify(cat.$slots)).toContain('图 1 猫');
  });

  test('go to your storage once, or stay when that fails', async () => {
    const names: string[] = [];
    const twice = { ...image, body: image.body + p(picture('i1')) };
    const [cat, , again] = await blocks(
      { ...twice, body: p(picture('i1')) + p(r('x')) + p(picture('i1')) },
      {
        uploadImage: async (file) => {
          names.push(file.name + ' ' + file.type);
          return '/files/1.png';
        },
      }
    );
    expect(names).toEqual(['cat.png image/png']);
    expect([cat.src, again.src]).toEqual(['/files/1.png', '/files/1.png']);
    const { state, notes } = await read(image, {
      uploadImage: () => Promise.reject(new Error('offline')),
    });
    expect(JSON.stringify(state)).toContain('data:image/png;base64,');
    expect(notes).toMatchObject([
      { feature: 'image-upload', result: 'changed' },
    ]);
  });

  test('linked and unknown pictures are reported and never loaded', async () => {
    const { state, notes } = await read({
      body: p(r('text') + picture('far') + picture('odd', 10, 10, 'Plan')),
      relations: [
        ['far', 'image', 'http://127.0.0.1:9/track.png', true],
        ['odd', 'image', 'media/a.emf'],
      ],
      files: { 'word/media/a.emf': 'not a picture a browser can show' },
    });
    expect(outline(state)).toBe('p{text}');
    expect(
      notes.map(({ feature, result, value }) => [feature, result, value])
    ).toEqual([
      ['image', 'removed', { file: 'http://127.0.0.1:9/track.png' }],
      ['image', 'removed', { file: 'word/media/a.emf', alt: 'Plan' }],
    ]);
  });

  test('the text of a text box follows its paragraph', async () => {
    const box = `<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing><wp:anchor><a:graphic><a:graphicData><wps:wsp><wps:txbx><w:txbxContent>${p(r('in the box'))}</w:txbxContent></wps:txbx></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></mc:Choice><mc:Fallback><w:pict><v:textbox><w:txbxContent>${p(r('in the box'))}</w:txbxContent></v:textbox></w:pict></mc:Fallback></mc:AlternateContent></w:r>`;
    expect(await show(p(r('before') + box) + p(r('after')))).toEqual([
      'p{before}',
      'p{in the box}',
      'p{after}',
    ]);
  });
});

test('footnotes are numbered and listed at the end', async () => {
  const note = (id: number) => `<w:r><w:footnoteReference w:id="${id}"/></w:r>`;
  const footnote = (id: number, text: string, type = '') =>
    `<w:footnote w:id="${id}"${type}>${p('<w:r><w:footnoteRef/></w:r>' + r(' ' + text))}</w:footnote>`;
  expect(
    await show({
      body: p(r('A') + note(3) + r(' B') + note(2)),
      footnotes:
        footnote(0, 'line', ' w:type="separator"') +
        footnote(2, 'two') +
        footnote(3, 'three'),
    })
  ).toEqual(['p{A[1] B[2]}', 'horizontalrule{}', '<number (three)(two)>']);
});

const change = (kind: string, text: string, author = 'Ada') =>
  `<w:${kind} w:id="1" w:author="${author}">${
    kind === 'del'
      ? `<w:r><w:delText xml:space="preserve">${text}</w:delText></w:r>`
      : r(text)
  }</w:${kind}>`;

describe('tracked changes', () => {
  const edited = p(
    r('The ') + change('del', 'old') + change('ins', 'new') + r(' text')
  );

  test('are accepted unless you ask for them', async () => {
    const { state, notes } = await read(edited);
    expect(outline(state)).toBe('p{The new text}');
    expect(notes).toMatchObject([
      { feature: 'revision', value: { author: 'Ada' } },
    ]);
  });

  test('a paragraph whose end was deleted runs on in the next', async () => {
    const body = p(r('one '), '<w:rPr><w:del w:id="1"/></w:rPr>') + p(r('two'));
    expect(await show(body)).toEqual(['p{one two}']);
  });

  test('become suggestions, and deleting then typing is one replace', async () => {
    const [first] = await blocks(edited, { changes: 'suggest' });
    const [, gone, added] = first.children;
    expect(gone).toMatchObject({
      type: 'heroui-suggestion-mark',
      change: 'replace',
      role: 'delete',
      children: [{ text: 'old' }],
    });
    expect(added).toMatchObject({
      role: 'insert',
      children: [{ text: 'new' }],
    });
    expect(added.suggestionId).toBe(gone.suggestionId as string);
  });

  test('a new paragraph is a suggestion of its own', async () => {
    const body =
      p(change('ins', 'added'), '<w:rPr><w:ins w:id="2"/></w:rPr>') +
      p(r('kept'));
    const [added] = await blocks(body, { changes: 'suggest' });
    expect(added).toMatchObject({
      type: 'heroui-suggestion-block',
      change: 'insert',
      blockType: 'paragraph',
      children: [{ text: 'added' }],
    });
  });
});

test('comments mark their text, with replies and whether they are done', async () => {
  const comment = (id: number, author: string, text: string) =>
    `<w:comment w:id="${id}" w:author="${author}" w:date="2026-03-04T05:06:07Z"><w:p w14:paraId="0000000${id}">${r(text)}</w:p></w:comment>`;
  const mark = (name: string, id: number) =>
    `<w:commentRange${name} w:id="${id}"/>`;
  const { state, notes } = await read({
    body:
      p(r('a ') + mark('Start', 1) + mark('Start', 2) + r('marked')) +
      p(r('and on') + mark('End', 1) + mark('End', 2) + r(' b')),
    comments:
      comment(1, 'Ada', 'Why?') +
      comment(2, 'Bo', 'Because.') +
      comment(3, 'Cy', 'Lost'),
    commentsExtended:
      '<w15:commentEx w15:paraId="00000001" w15:done="1"/><w15:commentEx w15:paraId="00000002" w15:paraIdParent="00000001" w15:done="1"/>',
  });
  const [first, second] = JSON.parse(JSON.stringify(state.root))
    .children as Json[];
  const marked = first.children[1];
  expect(marked.type).toBe('heroui-comment-mark');
  expect(marked.thread).toMatchObject({
    quote: 'marked and on',
    comments: [
      { author: 'Ada', content: 'Why?', timestamp: '2026-03-04T05:06:07.000Z' },
      { author: 'Bo', content: 'Because.' },
    ],
    resolved: { author: 'Bo' },
  });
  expect(second.children[0].thread).toEqual(marked.thread);
  expect(notes).toMatchObject([
    {
      feature: 'comment',
      result: 'removed',
      value: { author: 'Cy', text: 'Lost' },
    },
  ]);
});

describe('formulas', () => {
  const run = (text: string) => `<m:r><m:t>${text}</m:t></m:r>`;
  const e = (inside: string, name = 'e') => `<m:${name}>${inside}</m:${name}>`;
  const latex = async (inside: string) => {
    const [block] = await blocks(
      p(`<m:oMathPara><m:oMath>${inside}</m:oMath></m:oMathPara>`)
    );
    expect(block).toMatchObject({ type: 'equation', inline: false });
    return block.latex;
  };

  test('stay in their line', async () => {
    const body = p(
      r('so ') +
        `<m:oMath><m:sSup>${e(run('x'))}${e(run('2'), 'sup')}</m:sSup></m:oMath>`
    );
    expect(await show(body)).toEqual(['p{so $x^2$}']);
  });

  test('fractions, roots, sums, brackets and matrices', async () => {
    const value = (name: string, chr: string) => `<m:${name} m:val="${chr}"/>`;
    expect(
      await latex(
        `<m:f>${e(run('−b±') + `<m:rad><m:radPr><m:degHide/></m:radPr>${e(run('Δ'))}</m:rad>`, 'num')}${e(run('2a'), 'den')}</m:f>`
      )
    ).toBe('\\frac{-b\\pm \\sqrt{\\Delta}}{2a}');
    expect(
      await latex(
        `<m:nary><m:naryPr>${value('chr', '∑')}${value('limLoc', 'undOvr')}</m:naryPr>${e(run('i=1'), 'sub')}${e(run('n'), 'sup')}${e(run('α'))}</m:nary>`
      )
    ).toBe('\\sum_{i=1}^n \\alpha');
    expect(
      await latex(
        `<m:d><m:dPr>${value('begChr', '[')}${value('endChr', ']')}</m:dPr>${e(`<m:m><m:mr>${e(run('1'))}${e(run('0'))}</m:mr><m:mr>${e(run('0'))}${e(run('1'))}</m:mr></m:m>`)}</m:d>`
      )
    ).toBe('\\left[\\begin{matrix}1 & 0 \\\\ 0 & 1\\end{matrix}\\right]');
    expect(
      await latex(
        `<m:func>${e(`<m:limLow>${e(run('lim'))}${e(run('x→∞'), 'lim')}</m:limLow>`, 'fName')}${e(run('面积'))}</m:func>`
      )
    ).toBe('\\lim_{x\\to \\infty} {\\text{面积}}');
  });
});

test('pictures of one pixel are left out', async () => {
  const { state, notes } = await read({
    body: p(r('text') + picture('pic', 690, 42, 'spacer.gif')),
    relations: [['pic', 'image', 'media/a.gif']],
    files: { 'word/media/a.gif': spacer },
  });
  expect(outline(state)).toBe('p{text}');
  expect(notes.map(({ feature, value }) => [feature, value])).toEqual([
    ['shape', { name: 'spacer.gif' }],
  ]);
});

test('shapes without words are listed', async () => {
  const shape = `<w:r><w:drawing><wp:anchor><wp:docPr id="1" name="Oval 1"/><a:graphic><a:graphicData><wps:wsp><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
  const old = '<w:r><w:pict><v:line from="0,0" to="9,9"/></w:pict></w:r>';
  const { state, notes } = await read(p(r('text') + shape + old));
  expect(outline(state)).toBe('p{text}');
  expect(notes.map(({ feature, value }) => [feature, value])).toEqual([
    ['shape', { name: 'Oval 1' }],
    ['shape', { name: '' }],
  ]);
});

test('headers, footers and objects are listed with their words', async () => {
  const { notes } = await read({
    body: p(
      r('text') +
        '<w:r><w:object><o:OLEObject ProgID="Excel.Sheet.12"/></w:object></w:r>'
    ),
    relations: [['h', 'header', 'header1.xml']],
    files: {
      'word/header1.xml':
        '<x:hdr xmlns:x="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><x:p><x:r><x:t>机密</x:t></x:r></x:p></x:hdr>',
    },
  });
  expect(notes.map(({ feature, value }) => [feature, value])).toEqual([
    ['embedded-object', { kind: 'Excel.Sheet.12' }],
    ['header-footer', '机密'],
  ]);
});
