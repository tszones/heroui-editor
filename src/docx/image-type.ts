export interface ImageType {
  mime: string;
  extension: string;
  width?: number;
  height?: number;
}

const ascii = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.subarray(from, to));

/** The frame header of a JPEG holds its size. It comes after other segments. */
function jpegSize(view: DataView) {
  for (let at = 2; at + 9 < view.byteLength; ) {
    if (view.getUint8(at) !== 0xff) return {};
    const mark = view.getUint8(at + 1);
    if (mark === 0xff) {
      at++;
      continue;
    }
    const isFrame =
      mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark);
    if (isFrame)
      return { height: view.getUint16(at + 5), width: view.getUint16(at + 7) };
    at += 2 + view.getUint16(at + 2);
  }
  return {};
}

function webpSize(bytes: Uint8Array, view: DataView) {
  if (bytes.byteLength < 30) return {};
  const kind = ascii(bytes, 12, 16);
  const wide = (at: number) =>
    view.getUint16(at, true) + view.getUint8(at + 2) * 65536;
  if (kind === 'VP8X') return { width: wide(24) + 1, height: wide(27) + 1 };
  if (kind === 'VP8 ')
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  const bits = view.getUint32(21, true);
  return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
}

/** Reads the kind from the file itself: names in documents are often wrong. */
export function imageType(bytes: Uint8Array): ImageType | null {
  if (bytes.byteLength < 26) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0) === 0x89504e47)
    return {
      mime: 'image/png',
      extension: 'png',
      width: view.getUint32(16),
      height: view.getUint32(20),
    };
  if (view.getUint16(0) === 0xffd8)
    return { mime: 'image/jpeg', extension: 'jpg', ...jpegSize(view) };
  if (ascii(bytes, 0, 4) === 'GIF8')
    return {
      mime: 'image/gif',
      extension: 'gif',
      width: view.getUint16(6, true),
      height: view.getUint16(8, true),
    };
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP')
    return { mime: 'image/webp', extension: 'webp', ...webpSize(bytes, view) };
  if (ascii(bytes, 4, 12) === 'ftypavif')
    return { mime: 'image/avif', extension: 'avif' };
  return null;
}
