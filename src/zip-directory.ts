export type ZipErrorCode =
  | 'not-zip'
  | 'damaged'
  | 'encrypted'
  | 'too-large'
  | 'unsupported';

/** `code` says what is wrong, so you can show your own sentence for it. */
export class ZipError extends Error {
  readonly code: ZipErrorCode;

  constructor(code: ZipErrorCode, message: string) {
    super(message);
    this.name = 'ZipError';
    this.code = code;
  }
}

export interface ZipEntry {
  /**
   * As it is in the archive, with `/` between folders. A folder ends with `/`.
   * It can be any text, also `../a`, so never use it as a path on a disk.
   */
  name: string;
  /** Bytes when unpacked, as the archive says. */
  size: number;
}

export interface Entry extends ZipEntry {
  method: number;
  encrypted: boolean;
  crc: number;
  packed: number;
  offset: number;
}

export const damaged = (what: string) => new ZipError('damaged', what);
export const tooLarge = (what: string) => new ZipError('too-large', what);

const endMark = 0x06054b50;
const wideEndMark = 0x06064b50;
const wideLocatorMark = 0x07064b50;
const entryMark = 0x02014b50;
export const fileMark = 0x04034b50;
/** What a 32-bit field holds when the real number is somewhere else. */
const wide = 0xffffffff;

export async function slice(
  source: Blob,
  from: number,
  to: number
): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await source.slice(from, to).arrayBuffer());
}

export const viewOf = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

interface Directory {
  count: number;
  from: number;
  size: number;
}

/** The list of files is at the end, and a comment of up to 64 KB can follow. */
async function findDirectory(source: Blob): Promise<Directory> {
  const start = Math.max(0, source.size - 0xffff - 22 - 20);
  const view = viewOf(await slice(source, start, source.size));
  let at = view.byteLength - 22;
  while (at >= 0 && view.getUint32(at, true) !== endMark) at--;
  if (at < 0) throw damaged('The end of the archive is missing.');
  const directory = {
    count: view.getUint16(at + 10, true),
    size: view.getUint32(at + 12, true),
    from: view.getUint32(at + 16, true),
  };
  const isWide = directory.count === 0xffff || directory.from === wide;
  const locator = at - 20;
  if (!isWide || locator < 0) return directory;
  if (view.getUint32(locator, true) !== wideLocatorMark) return directory;
  const from = Number(view.getBigUint64(locator + 8, true));
  const end = viewOf(await slice(source, from, from + 56));
  if (end.byteLength < 56 || end.getUint32(0, true) !== wideEndMark)
    throw damaged('The end of the archive is broken.');
  return {
    count: Number(end.getBigUint64(32, true)),
    size: Number(end.getBigUint64(40, true)),
    from: Number(end.getBigUint64(48, true)),
  };
}

/** Archives over 4 GB, and some writers that stream, keep sizes elsewhere. */
function readWide(view: DataView, entry: Entry, from: number, to: number) {
  for (let at = from; at + 4 <= to; ) {
    const id = view.getUint16(at, true);
    const end = at + 4 + view.getUint16(at + 2, true);
    if (id === 1 && end <= to) {
      let next = at + 4;
      for (const field of ['size', 'packed', 'offset'] as const)
        if (entry[field] === wide && next + 8 <= end) {
          entry[field] = Number(view.getBigUint64(next, true));
          next += 8;
        }
      return;
    }
    at = end;
  }
}

export async function readEntries(
  source: Blob,
  maxFiles: number
): Promise<Entry[]> {
  const { count, from, size } = await findDirectory(source);
  if (count > maxFiles) throw tooLarge('The archive lists too many files.');
  // A name takes up to 64 KB, but no honest list needs that much for each.
  if (size > count * 4096 + 0xffff)
    throw damaged('The list of files is broken.');
  const bytes = await slice(source, from, from + size);
  const view = viewOf(bytes);
  const decoder = new TextDecoder();
  const entries: Entry[] = [];
  for (let i = 0, at = 0; i < count; i++) {
    if (at + 46 > view.byteLength || view.getUint32(at, true) !== entryMark)
      throw damaged('The list of files is broken.');
    const nameEnd = at + 46 + view.getUint16(at + 28, true);
    const extraEnd = nameEnd + view.getUint16(at + 30, true);
    const entry: Entry = {
      // Some writers use backslashes.
      name: decoder
        .decode(bytes.subarray(at + 46, nameEnd))
        .replace(/\\/g, '/'),
      method: view.getUint16(at + 10, true),
      encrypted: (view.getUint16(at + 8, true) & 1) === 1,
      crc: view.getUint32(at + 16, true),
      packed: view.getUint32(at + 20, true),
      size: view.getUint32(at + 24, true),
      offset: view.getUint32(at + 42, true),
    };
    if (extraEnd <= view.byteLength) readWide(view, entry, nameEnd, extraEnd);
    entries.push(entry);
    at = extraEnd + view.getUint16(at + 32, true);
  }
  return entries;
}
