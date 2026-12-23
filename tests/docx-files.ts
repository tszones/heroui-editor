import { deflateRawSync } from 'node:zlib';

/** Small Word files, written part by part, so a test shows what is in them. */
export interface DocxParts {
  /** The contents of `w:body`. */
  body: string;
  styles?: string;
  numbering?: string;
  comments?: string;
  commentsExtended?: string;
  footnotes?: string;
  /** Extra relations of the document: id, kind, target. */
  relations?: [id: string, kind: string, target: string, external?: boolean][];
  files?: Record<string, string | Uint8Array>;
}

const office = 'http://schemas.openxmlformats.org';
const namespaces = Object.entries({
  w: `${office}/wordprocessingml/2006/main`,
  r: `${office}/officeDocument/2006/relationships`,
  a: `${office}/drawingml/2006/main`,
  pic: `${office}/drawingml/2006/picture`,
  wp: `${office}/drawingml/2006/wordprocessingDrawing`,
  m: `${office}/officeDocument/2006/math`,
  mc: `${office}/markup-compatibility/2006`,
  wps: 'http://schemas.microsoft.com/office/word/2010/wordprocessingShape',
  w14: 'http://schemas.microsoft.com/office/word/2010/wordml',
  w15: 'http://schemas.microsoft.com/office/word/2012/wordml',
  v: 'urn:schemas-microsoft-com:vml',
  o: 'urn:schemas-microsoft-com:office:office',
})
  .map(([prefix, uri]) => `xmlns:${prefix}="${uri}"`)
  .join(' ');

const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const part = (name: string, inside: string) =>
  `${xml}<w:${name} ${namespaces}>${inside}</w:${name}>`;

const relation = ([id, kind, target, external]: NonNullable<
  DocxParts['relations']
>[number]) =>
  `<Relationship Id="${id}" Type="${office}/officeDocument/2006/relationships/${kind}" Target="${target}"${external ? ' TargetMode="External"' : ''}/>`;
const relationships = (list: NonNullable<DocxParts['relations']>) =>
  `${xml}<Relationships xmlns="${office}/package/2006/relationships">${list.map(relation).join('')}</Relationships>`;

export function docx(parts: DocxParts | string): Uint8Array<ArrayBuffer> {
  const given = typeof parts === 'string' ? { body: parts } : parts;
  const files: Record<string, string | Uint8Array> = {};
  const relations = [...(given.relations ?? [])];
  const optional = {
    styles: ['styles', given.styles],
    numbering: ['numbering', given.numbering],
    comments: ['comments', given.comments],
    footnotes: ['footnotes', given.footnotes],
  } as const;
  for (const [kind, [root, inside]] of Object.entries(optional)) {
    if (inside === undefined) continue;
    files[`word/${kind}.xml`] = part(root, inside);
    relations.push([`own-${kind}`, kind, `${kind}.xml`]);
  }
  if (given.commentsExtended !== undefined) {
    files['word/commentsExtended.xml'] =
      `${xml}<w15:commentsEx ${namespaces}>${given.commentsExtended}</w15:commentsEx>`;
    relations.push(['own-ex', 'commentsExtended', 'commentsExtended.xml']);
  }
  return zip({
    '_rels/.rels': relationships([
      ['rId1', 'officeDocument', 'word/document.xml'],
    ]),
    'word/document.xml': part('document', `<w:body>${given.body}</w:body>`),
    'word/_rels/document.xml.rels': relationships(relations),
    ...files,
    ...given.files,
  });
}

function crc32(bytes: Uint8Array): number {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ -1) >>> 0;
}

export interface ZipChanges {
  /** Lies about the unpacked size of every file. */
  claimedSize?: number;
  /** General purpose flags. Bit 0 means encrypted. */
  flags?: number;
  /** Writes sizes and places the way archives over 4 GB do. */
  wide?: boolean;
}

export function zip(
  files: Record<string, string | Uint8Array>,
  { claimedSize, flags = 0, wide = false }: ZipChanges = {}
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  const names = Object.keys(files);
  for (const name of names) {
    const value = files[name];
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    const packed = deflateRawSync(bytes);
    const label = encoder.encode(name);
    const record = (mark: number, extra: number) => {
      const head = new DataView(new ArrayBuffer(extra));
      const at = extra === 46 ? 2 : 0;
      head.setUint32(0, mark, true);
      head.setUint16(4 + at, 20, true);
      head.setUint16(6 + at, flags, true);
      head.setUint16(8 + at, 8, true);
      head.setUint32(14 + at, crc32(bytes), true);
      head.setUint32(18 + at, packed.byteLength, true);
      head.setUint32(22 + at, claimedSize ?? bytes.byteLength, true);
      head.setUint16(26 + at, label.byteLength, true);
      if (at) head.setUint32(42, offset, true);
      return new Uint8Array(head.buffer);
    };
    const listed = record(0x02014b50, 46);
    const extra = new DataView(new ArrayBuffer(wide ? 28 : 0));
    if (wide) {
      extra.setUint16(0, 1, true);
      extra.setUint16(2, 24, true);
      extra.setBigUint64(4, BigInt(bytes.byteLength), true);
      extra.setBigUint64(12, BigInt(packed.byteLength), true);
      extra.setBigUint64(20, BigInt(offset), true);
      const view = new DataView(listed.buffer);
      for (const at of [20, 24, 42]) view.setUint32(at, 0xffffffff, true);
      view.setUint16(30, 28, true);
    }
    directory.push(listed, label, new Uint8Array(extra.buffer));
    chunks.push(record(0x04034b50, 30), label, packed);
    offset += 30 + label.byteLength + packed.byteLength;
  }
  const size = directory.reduce((sum, item) => sum + item.byteLength, 0);
  const ends = wide ? [wideEnd(names.length, size, offset)] : [];
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, wide ? 0xffff : names.length, true);
  end.setUint16(10, wide ? 0xffff : names.length, true);
  end.setUint32(12, wide ? 0xffffffff : size, true);
  end.setUint32(16, wide ? 0xffffffff : offset, true);
  return new Uint8Array(
    Buffer.concat([
      ...chunks,
      ...directory,
      ...ends,
      new Uint8Array(end.buffer),
    ])
  );
}

function wideEnd(count: number, size: number, offset: number): Uint8Array {
  const view = new DataView(new ArrayBuffer(76));
  view.setUint32(0, 0x06064b50, true);
  view.setBigUint64(4, 44n, true);
  view.setBigUint64(24, BigInt(count), true);
  view.setBigUint64(32, BigInt(count), true);
  view.setBigUint64(40, BigInt(size), true);
  view.setBigUint64(48, BigInt(offset), true);
  view.setUint32(56, 0x07064b50, true);
  view.setBigUint64(64, BigInt(offset + size), true);
  view.setUint32(72, 1, true);
  return new Uint8Array(view.buffer);
}

export const p = (inside: string, properties = '') =>
  `<w:p>${properties ? `<w:pPr>${properties}</w:pPr>` : ''}${inside}</w:p>`;

export const r = (text: string, properties = '') =>
  `<w:r>${properties ? `<w:rPr>${properties}</w:rPr>` : ''}<w:t xml:space="preserve">${text}</w:t></w:r>`;

export const styled = (id: string, text: string) =>
  p(r(text), `<w:pStyle w:val="${id}"/>`);

export const item = (list: number, level: number, text: string) =>
  p(
    r(text),
    `<w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="${list}"/></w:numPr>`
  );

export const style = (
  id: string,
  name: string,
  inside = '',
  type = 'paragraph'
) =>
  `<w:style w:type="${type}" w:styleId="${id}"><w:name w:val="${name}"/>${inside}</w:style>`;

export const level = (
  index: number,
  format: string,
  text: string,
  inside = ''
) =>
  `<w:lvl w:ilvl="${index}"><w:start w:val="1"/><w:numFmt w:val="${format}"/>${inside}<w:lvlText w:val="${text}"/></w:lvl>`;

export const cell = (inside: string, properties = '') =>
  `<w:tc>${properties ? `<w:tcPr>${properties}</w:tcPr>` : ''}${inside}</w:tc>`;

/** A picture in a line, `width` by `height` px. */
export const picture = (id: string, width = 100, height = 50, alt = '') =>
  `<w:r><w:drawing><wp:inline><wp:extent cx="${width * 9525}" cy="${height * 9525}"/><wp:docPr id="1" name="Picture" descr="${alt}"/><a:graphic><a:graphicData uri="${office}/drawingml/2006/picture"><pic:pic><pic:blipFill><a:blip r:embed="${id}"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

/** Four by two blue pixels. */
export const png = new Uint8Array(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAEklEQVR4nGNkCDjBAANMDEgAABnGARwQT4/rAAAAAElFTkSuQmCC',
    'base64'
  )
);

/** One pixel, which web pages used to keep things apart. */
export const spacer = new Uint8Array(
  Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    'base64'
  )
);
