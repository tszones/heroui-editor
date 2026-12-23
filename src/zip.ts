import {
  damaged,
  type Entry,
  fileMark,
  readEntries,
  slice,
  tooLarge,
  viewOf,
  type ZipEntry,
  ZipError,
  type ZipErrorCode,
} from './zip-directory.ts';

export { type ZipEntry, ZipError, type ZipErrorCode };

/** An archive can come from anyone, so there is a limit to everything. */
export interface ZipLimits {
  /** Files it may list. 10,000 by default. */
  maxFiles?: number;
  /** Bytes it may take when unpacked, over all files you read. 256 MB. */
  maxSize?: number;
  /** Bytes one file may take when unpacked. The same as `maxSize`. */
  maxFileSize?: number;
}

let crcTable: Uint32Array | undefined;

function crc32(bytes: Uint8Array): number {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    let value = n;
    for (let bit = 0; bit < 8; bit++)
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value;
  });
  let crc = -1;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}

/** Stops as soon as there is more than the archive promised. */
async function inflate(packed: Blob, { name, size }: Entry) {
  const reader = packed
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
    .getReader();
  const parts: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > size) {
      await reader.cancel().catch(() => undefined);
      throw damaged(`"${name}" is larger than the archive says.`);
    }
    parts.push(value);
  }
  const out = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.byteLength;
  }
  return out;
}

/** An open archive. Files are read from the source when you ask for them. */
export interface ZipReader {
  /** Every file and folder, in the order of the archive. */
  readonly files: readonly ZipEntry[];
  /** Unpacks one file. Null when there is no file with exactly this name. */
  read(name: string): Promise<Uint8Array<ArrayBuffer> | null>;
}

class Reader implements ZipReader {
  readonly files: readonly ZipEntry[];
  private readonly entries: Map<string, Entry>;
  private readonly counted = new Set<Entry>();
  private unpacked = 0;

  constructor(
    private readonly source: Blob,
    entries: readonly Entry[],
    private readonly limits: Required<ZipLimits>
  ) {
    this.files = entries.map(({ name, size }) => ({ name, size }));
    this.entries = new Map(entries.map((entry) => [entry.name, entry]));
  }

  async read(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
    const entry = this.entries.get(name);
    if (!entry) return null;
    if (entry.encrypted)
      throw new ZipError('encrypted', `"${name}" has a password.`);
    if (entry.method !== 0 && entry.method !== 8)
      throw new ZipError(
        'unsupported',
        `"${name}" is packed in a way browsers cannot read.`
      );
    this.count(entry);
    const packed = await this.packed(entry);
    let out: Uint8Array<ArrayBuffer>;
    try {
      out =
        entry.method === 0
          ? new Uint8Array(await packed.arrayBuffer())
          : await inflate(packed, entry);
    } catch (error) {
      if (error instanceof ZipError) throw error;
      throw damaged(`"${name}" cannot be unpacked.`);
    }
    if (out.byteLength !== entry.size || crc32(out) !== entry.crc)
      throw damaged(`"${name}" is incomplete.`);
    return out;
  }

  /** Counts before unpacking, so a refused file costs nothing. */
  private count(entry: Entry) {
    if (this.counted.has(entry)) return;
    const { maxFileSize, maxSize } = this.limits;
    if (entry.size > maxFileSize || this.unpacked + entry.size > maxSize)
      throw tooLarge(`"${entry.name}" is too large to unpack.`);
    this.counted.add(entry);
    this.unpacked += entry.size;
  }

  private async packed({ name, offset, packed }: Entry): Promise<Blob> {
    const head = viewOf(await slice(this.source, offset, offset + 30));
    if (head.byteLength < 30 || head.getUint32(0, true) !== fileMark)
      throw damaged(`"${name}" is missing.`);
    const start =
      offset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    if (start + packed > this.source.size)
      throw damaged(`"${name}" is incomplete.`);
    return this.source.slice(start, start + packed);
  }
}

/**
 * Opens a .zip archive from anywhere, in the browser or on a server. Only its
 * list of files is read now, so a `File` of several hundred MB opens at once.
 */
export async function openZip(
  source: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>,
  { maxFiles = 10_000, maxSize = 256 * 1024 * 1024, ...rest }: ZipLimits = {}
): Promise<ZipReader> {
  const blob = source instanceof Blob ? source : new Blob([source]);
  const mark = await slice(blob, 0, 2);
  if (mark[0] !== 0x50 || mark[1] !== 0x4b)
    throw new ZipError('not-zip', 'This is not a .zip archive.');
  const entries = await readEntries(blob, maxFiles);
  const maxFileSize = rest.maxFileSize ?? maxSize;
  return new Reader(blob, entries, { maxFiles, maxSize, maxFileSize });
}
