import { expect, test } from 'bun:test';
import {
  DocxError,
  type DocxErrorCode,
  type DocxInput,
  fromDocx,
} from '../src/docx.ts';
import { docx, p, r, zip } from './docx-files.ts';
import { outline } from './migrate-helpers.ts';

const reason = async (input: DocxInput, maxSize?: number) => {
  try {
    await fromDocx(input, { maxSize });
  } catch (error) {
    if (error instanceof DocxError) {
      expect(error.message).toMatch(/^This .+\.$/);
      return error.code;
    }
    throw error;
  }
  return 'read' as const;
};

const utf16 = (text: string) => new Uint8Array(Buffer.from(text, 'utf16le'));
const container = (stream: string) => {
  const bytes = new Uint8Array(2048);
  bytes.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  bytes.set(utf16(stream), 1024);
  return bytes;
};
const good = docx(p(r('Hello')));

test('files that are not Word documents say what they are', async () => {
  const cases: [Uint8Array<ArrayBuffer>, DocxErrorCode][] = [
    [new Uint8Array(), 'not-docx'],
    [new TextEncoder().encode('<html><body>Hi</body></html>'), 'not-docx'],
    [zip({ 'xl/workbook.xml': '<workbook/>' }), 'not-docx'],
    [container('WordDocument'), 'old-word'],
    [container('EncryptedPackage'), 'encrypted'],
    [container('Workbook'), 'not-docx'],
    [zip({ '_rels/.rels': '<a/>' }, { flags: 1 }), 'encrypted'],
  ];
  for (const [bytes, code] of cases) expect(await reason(bytes)).toBe(code);
});

test('a file cut off or changed anywhere never throws anything else', async () => {
  const seen = new Set<string>();
  for (let end = 0; end < good.length; end += 41)
    seen.add(await reason(good.slice(0, end)));
  for (let at = 0; at < good.length; at += 7) {
    const broken = good.slice();
    broken[at] ^= 0x55;
    seen.add(await reason(broken));
  }
  expect(seen).toContain('damaged');
  expect(seen).toContain('read');
});

test('a file that unpacks to more than it says, or than allowed, is refused', async () => {
  const zeros = '<!--' + ' '.repeat(5_000_000) + '-->';
  const parts = {
    '_rels/.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="a" Type="x/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/document.xml': zeros,
  };
  expect(await reason(zip(parts, { claimedSize: 400 }))).toBe('damaged');
  expect(await reason(zip(parts), 1_000_000)).toBe('too-large');
  expect(await reason(good, 100)).toBe('too-large');
});

test('entities, deep nesting and huge spans cannot blow up', async () => {
  const main = (xml: string) =>
    zip({
      '_rels/.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="a" Type="x/officeDocument" Target="/word/document.xml"/></Relationships>`,
      'word/document.xml': xml,
    });
  const bomb = '<!DOCTYPE a [<!ENTITY b "&#x61;">]><a>&b;</a>';
  expect(await reason(main(bomb))).toBe('damaged');
  expect(await reason(main('<a>'.repeat(5000)))).toBe('damaged');
  expect(await reason(main('<a <a <a "'.repeat(100_000)))).toBe('damaged');
  const wide = `<w:tbl><w:tr><w:tc><w:tcPr><w:gridSpan w:val="2000000000"/></w:tcPr>${p(r('a'))}</w:tc></w:tr></w:tbl>`;
  expect(outline((await fromDocx(docx(wide))).state)).toBe('table{|p{a}|}');
});

test('styles, comments and lists that refer to themselves end', async () => {
  const loop = (id: string, base: string) =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${id}"/><w:basedOn w:val="${base}"/></w:style>`;
  const { state } = await fromDocx(
    docx({
      body: p(r('a'), '<w:pStyle w:val="x"/>'),
      styles: loop('x', 'y') + loop('y', 'x'),
      comments: '<w:comment w:id="1"><w:p w14:paraId="1"/></w:comment>',
      commentsExtended: '<w15:commentEx w15:paraId="1" w15:paraIdParent="1"/>',
    })
  );
  expect(outline(state)).toBe('p{a}');
});

test('reads files, buffers and views, and stops when told to', async () => {
  const buffer = new ArrayBuffer(good.length + 8);
  new Uint8Array(buffer, 8).set(good);
  for (const input of [
    new File([good], 'a.docx'),
    good.buffer,
    new Uint8Array(buffer, 8),
  ])
    expect(await reason(input)).toBe('read');
  const controller = new AbortController();
  controller.abort();
  expect(fromDocx(good, { signal: controller.signal })).rejects.toThrow(
    'abort'
  );
});

test('a field that was never finished does not hide the text behind it', async () => {
  const mark = (type: string) =>
    `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`;
  const page = `${mark('begin')}<w:r><w:instrText> PAGE </w:instrText></w:r>`;
  const { state, notes } = await fromDocx(
    docx(p(r('one ') + page + r('two')) + p(r('three')) + p(r('four')))
  );
  expect(outline(state).split('\n')).toEqual(['p{one}', 'p{three}', 'p{four}']);
  expect(notes).toMatchObject([
    { feature: 'hidden-text', value: 'two', at: ['block 1'] },
  ]);
  // The result of a field can also begin in a later paragraph.
  const late =
    p(page) + p(mark('separate') + r('7')) + p(mark('end') + r('end'));
  expect(outline((await fromDocx(docx(late))).state).split('\n')).toEqual([
    'p{7}',
    'p{end}',
  ]);
});

test('code never holds the deleted and the new words side by side', async () => {
  const mono = '<w:rFonts w:ascii="Consolas"/>';
  const gone = (words: string) =>
    `<w:del w:id="1" w:author="Ada"><w:r><w:rPr>${mono}</w:rPr><w:delText>${words}</w:delText></w:r></w:del>`;
  const body =
    p(r('text')) +
    p(
      r('total = ', mono) +
        gone('1') +
        `<w:ins w:id="2" w:author="Ada">${r('2', mono)}</w:ins>`
    ) +
    p(gone('old()'), '<w:rPr><w:del w:id="3"/></w:rPr>') +
    p(r('run()', mono));
  for (const changes of ['accept', 'suggest'] as const) {
    const { state, notes } = await fromDocx(docx(body), { changes });
    expect(outline(state)).toBe('p{text}\ncode{total = 2/run()}');
    expect(notes.map(({ feature }) => feature)).toEqual(['revision']);
  }
});
