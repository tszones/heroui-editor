export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const table = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1)
    value = value & 1 ? 0xed_b8_83_20 ^ (value >>> 1) : value >>> 1;
  return value;
});

function checksum(data: Uint8Array): number {
  let sum = 0xff_ff_ff_ff;
  for (const byte of data) sum = table[(sum ^ byte) & 0xff] ^ (sum >>> 8);
  return (sum ^ 0xff_ff_ff_ff) >>> 0;
}

/** Little-endian numbers, each with its size in bytes. */
function record(...fields: [value: number, size: 2 | 4][]): Uint8Array {
  const view = new DataView(
    new ArrayBuffer(fields.reduce((sum, [, size]) => sum + size, 0))
  );
  let at = 0;
  for (const [value, size] of fields) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  }
  return new Uint8Array(view.buffer);
}

/** File names are UTF-8. January 1, 1980 is the first date a zip can hold. */
const utf8 = 0x08_00;
const firstDay = 0x21;

/** A zip without compression: pictures are compressed already. */
export function zip(entries: readonly ZipEntry[]): Blob {
  const files: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const label = new TextEncoder().encode(name);
    const shared: [number, 2 | 4][] = [
      [20, 2],
      [utf8, 2],
      [0, 2],
      [0, 2],
      [firstDay, 2],
      [checksum(data), 4],
      [data.length, 4],
      [data.length, 4],
      [label.length, 2],
      [0, 2],
    ];
    const header = record([0x04_03_4b_50, 4], ...shared);
    files.push(header, label, data);
    directory.push(
      record(
        [0x02_01_4b_50, 4],
        [20, 2],
        ...shared,
        [0, 2],
        [0, 2],
        [0, 2],
        [0, 4],
        [offset, 4]
      ),
      label
    );
    offset += header.length + label.length + data.length;
  }
  const size = directory.reduce((sum, part) => sum + part.length, 0);
  const end = record(
    [0x06_05_4b_50, 4],
    [0, 2],
    [0, 2],
    [entries.length, 2],
    [entries.length, 2],
    [size, 4],
    [offset, 4],
    [0, 2]
  );
  return new Blob([...files, ...directory, end] as BlobPart[], {
    type: 'application/zip',
  });
}
