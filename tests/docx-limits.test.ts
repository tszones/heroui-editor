import { expect, test } from 'bun:test';
import { DocxError, fromDocx } from '../src/docx.ts';
import type { JsonNode } from '../src/migrate/types.ts';
import { cell, docx, p, picture, png, r, style, zip } from './docx-files.ts';

/** Files of a few kilobytes that would keep a server busy for minutes. */
const many = (count: number, make: (index: number) => string) =>
  Array.from({ length: count }, (_, index) => make(index)).join('');

const depthOf = (node: JsonNode, type: string): number =>
  (node.type === type ? 1 : 0) +
  Math.max(0, ...(node.children ?? []).map((item) => depthOf(item, type)));

const read = async (...input: Parameters<typeof fromDocx>) => {
  const { state, notes } = await fromDocx(...input);
  const { root }: { root: JsonNode } = JSON.parse(JSON.stringify(state));
  return { root, state, notes };
};

const picturePart = { 'word/media/a.png': png };
const pictureRelation = ['pic', 'image', 'media/a.png'] as [
  string,
  string,
  string,
];

test('text has at most 30 comments at once, and the rest are listed', async () => {
  const { root, notes } = await read(
    docx({
      body: p(
        many(200, (id) => `<w:commentRangeStart w:id="${id}"/>`) +
          many(200, () => r('a', '<w:b/>') + r('b'))
      ),
      comments: many(
        200,
        (id) => `<w:comment w:id="${id}">${p(r('note ' + id))}</w:comment>`
      ),
    })
  );
  expect(depthOf(root, 'heroui-comment-mark')).toBe(30);
  const lost = notes.filter(({ feature }) => feature === 'comment');
  expect(lost).toHaveLength(170);
});

test('a header used by many sections is read once', async () => {
  const { notes } = await read(
    docx({
      body: p(r('a')),
      relations: Array.from({ length: 3000 }, (_, index) => [
        'h' + index,
        'header',
        index % 2 ? 'header1.xml' : './HEADER1.xml',
      ]),
      files: {
        'word/header1.xml': `<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${many(2000, () => p(r('head')))}</w:hdr>`,
      },
    })
  );
  const headers = notes.filter(({ feature }) => feature === 'header-footer');
  expect(headers.map(({ at }) => at)).toEqual([['header']]);
});

test('styles that build on thousands of others', async () => {
  const count = 3000;
  const { root } = await read(
    docx({
      body: many(count, (i) => p(r('a'), `<w:pStyle w:val="s${i}"/>`)),
      styles: many(count, (i) =>
        style('s' + i, 's' + i, `<w:basedOn w:val="s${i + 1}"/>`)
      ),
    })
  );
  expect(root.children).toHaveLength(count);
});

test('one wide row does not make thousands of others as wide', async () => {
  const wide = (rows: number) =>
    docx(
      `<w:tbl><w:tr>${many(300, (i) => cell(p(r('c' + i))))}</w:tr>${many(rows, () => `<w:tr>${cell(p(''))}</w:tr>`)}</w:tbl>`
    );
  const { root } = await read(wide(2));
  const [first] = root.children?.[0].children ?? [];
  expect(first.children).toHaveLength(200);
  expect(JSON.stringify(first)).toContain('c299');
  await expect(fromDocx(wide(2000))).rejects.toMatchObject({
    code: 'too-large',
  });
});

test('a picture used hundreds of times', async () => {
  const files = {
    'word/media/a.png': new Uint8Array(
      Buffer.concat([png, Buffer.alloc(3_000_000)])
    ),
  };
  const file = docx({
    body: many(20, () => p(picture('pic'))),
    relations: [pictureRelation],
    files,
  });
  const inside = await read(file);
  const images = ({ children = [] }: JsonNode) =>
    children.filter(({ type }) => type === 'image').length;
  // Four million letters each: the first one, and as many as fit in 32.
  expect(images(inside.root)).toBe(8);
  expect(inside.notes.map(({ feature }) => feature)).toContain('image-upload');
  const stored = await read(file, {
    uploadImage: async () => 'https://a.example/a.png',
  });
  expect(images(stored.root)).toBe(20);
});

test('namespaces cannot be nested without end', async () => {
  const relations = `<R xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="a" Type="x/officeDocument" Target="word/document.xml"/></R>`;
  const file = (depth: number) =>
    zip({
      '_rels/.rels': relations,
      'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ${many(5000, (i) => `xmlns:a${i}="u"`)}><w:body>${many(depth, (i) => `<w:sdt xmlns:b${i}="u"><w:sdtContent>`)}${many(5000, () => '<w:p xmlns:z="1"/>')}${p(r('a'))}${'</w:sdtContent></w:sdt>'.repeat(depth)}</w:body></w:document>`,
    });
  const { root } = await read(file(10));
  expect(root.children).toHaveLength(1);
  await expect(fromDocx(file(100))).rejects.toBeInstanceOf(DocxError);
});

test('words of the file are never looked up as code', async () => {
  const { state } = await read(
    docx({
      body:
        p(
          picture('pic')
            .replaceAll('wp:inline', 'wp:anchor')
            .replace(
              '<wp:extent',
              '<wp:positionH><wp:align>constructor</wp:align></wp:positionH><wp:extent'
            )
        ) +
        p(r('a &constructor; b', '<w:highlight w:val="constructor"/>')) +
        p(
          r('c', '<w:vertAlign w:val="constructor"/>'),
          '<w:jc w:val="constructor"/>'
        ),
      relations: [pictureRelation],
      files: picturePart,
    })
  );
  const seen: string[] = [];
  JSON.stringify(state, (key, value) => {
    if (typeof value === 'function') seen.push(key);
    return value;
  });
  expect(seen).toEqual([]);
  expect(JSON.stringify(state)).toContain('a &constructor; b');
});

test('the name of an uploaded picture is a plain, short name', async () => {
  const nameFor = async (name: string) => {
    const names: string[] = [];
    await fromDocx(
      docx({
        body: p(picture('pic')),
        relations: [['pic', 'image', 'media/' + encodeURIComponent(name)]],
        files: { ['word/media/' + name]: png },
      }),
      {
        uploadImage: async (file) => {
          names.push(file.name);
          return 'https://a.example/a.png';
        },
      }
    );
    return names[0];
  };
  expect(await nameFor('photo\u202egnp.exe.png')).toBe('photognp.exe.png');
  expect(await nameFor('a\u0001b.png')).toBe('ab.png');
  expect(await nameFor('<img src=x>.png')).toBe('img src=x.png');
  expect(await nameFor('照片 1.png')).toBe('照片 1.png');
  expect(await nameFor('a'.repeat(5000) + '.png')).toHaveLength(104);
});
