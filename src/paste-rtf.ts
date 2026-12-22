/** Skips the rest of a picture header: control words and nested groups. */
function skipHeader(rtf: string, start: number): number {
  let index = start;
  while (index < rtf.length) {
    const character = rtf[index];
    if (character === '{') {
      let depth = 0;
      do {
        if (rtf[index] === '{') depth++;
        else if (rtf[index] === '}') depth--;
        index++;
      } while (depth > 0 && index < rtf.length);
    } else if (character === '\\') {
      index++;
      while (/[a-z\d*-]/i.test(rtf[index] ?? '')) index++;
    } else if (/\s/.test(character)) index++;
    else break;
  }
  return index;
}

function encodeHex(hex: string): string {
  const parts: string[] = [];
  const size = 0x8000;
  for (let start = 0; start < hex.length; start += size) {
    const bytes: number[] = [];
    for (let i = start; i < Math.min(start + size, hex.length); i += 2)
      bytes.push(Number.parseInt(hex.slice(i, i + 2), 16));
    parts.push(String.fromCharCode(...bytes));
  }
  return btoa(parts.join(''));
}

/** Word adds a second copy of a picture for programs that need an old format. */
function isFallback(rtf: string, index: number): boolean {
  const group = rtf.lastIndexOf('\\nonshppict', index);
  if (group < 0) return false;
  let depth = 0;
  for (let i = group; i < index && depth >= 0; i++) {
    if (rtf[i] === '{') depth++;
    else if (rtf[i] === '}') depth--;
  }
  return depth >= 0;
}

/** The PNG and JPEG pictures of an RTF document, in order, as data URLs. */
export function readRtfImages(rtf: string): string[] {
  const images: string[] = [];
  for (const match of rtf.matchAll(/\\(png|jpeg)blip/g)) {
    if (isFallback(rtf, match.index)) continue;
    const start = skipHeader(rtf, match.index + match[0].length);
    const hex = rtf.slice(start, rtf.indexOf('}', start)).replace(/\s+/g, '');
    if (hex.length % 2 === 0 && /^[\da-f]+$/i.test(hex))
      images.push(`data:image/${match[1]};base64,${encodeHex(hex)}`);
  }
  return images;
}

/**
 * Word and WPS name a temporary file in the HTML, which a page cannot read.
 * The picture itself is in the RTF of the same copy.
 */
export function restoreLocalImages(document: Document, rtf: string): void {
  const local = document.body.querySelectorAll('img[src^="file:"]');
  if (local.length === 0 || !rtf) return;
  const images = readRtfImages(rtf);
  // A wrong picture is worse than a missing one.
  if (images.length !== local.length) return;
  for (const [index, image] of local.entries())
    image.setAttribute('src', images[index]);
}
