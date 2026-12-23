import type { ProjectFiles } from './project-files.ts';

function crc32(bytes: Uint8Array) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

/** Numbers as a .zip writes them: `[value, bytes]`, the lowest byte first. */
function numbers(...fields: [value: number, size: 2 | 4][]) {
  const bytes = new Uint8Array(fields.reduce((sum, [, size]) => sum + size, 0));
  const view = new DataView(bytes.buffer);
  let at = 0;
  for (const [value, size] of fields) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  }
  return bytes;
}

/** Midnight on January 1, 1980, the first day a .zip can name. */
const firstDay = 0x0021;
const utf8Names = 0x0800;

/** A few small text files as a .zip, in one folder. Not compressed. */
export function zipFiles(folder: string, files: ProjectFiles): Blob {
  const encoder = new TextEncoder();
  const contents: Uint8Array<ArrayBuffer>[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  const lengthOf = (parts: Uint8Array[]) =>
    parts.reduce((sum, part) => sum + part.length, 0);
  for (const [path, text] of Object.entries(files)) {
    const name = encoder.encode(`${folder}/${path}`);
    const data = encoder.encode(text);
    const start = lengthOf(contents);
    const about = numbers(
      [20, 2],
      [utf8Names, 2],
      [0, 2],
      [0, 2],
      [firstDay, 2],
      [crc32(data), 4],
      [data.length, 4],
      [data.length, 4],
      [name.length, 2],
      [0, 2]
    );
    contents.push(numbers([0x04034b50, 4]), about, name, data);
    directory.push(
      numbers([0x02014b50, 4], [20, 2]),
      about,
      numbers([0, 2], [0, 2], [0, 2], [0, 4], [start, 4]),
      name
    );
  }
  const count = Object.keys(files).length;
  const end = numbers(
    [0x06054b50, 4],
    [0, 2],
    [0, 2],
    [count, 2],
    [count, 2],
    [lengthOf(directory), 4],
    [lengthOf(contents), 4],
    [0, 2]
  );
  return new Blob([...contents, ...directory, end], {
    type: 'application/zip',
  });
}
