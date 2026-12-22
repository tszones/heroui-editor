export interface DocumentStats {
  words: number;
  characters: number;
}

const cjkPattern =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/g;
const wordPattern = /[\p{L}\p{N}][\p{L}\p{M}\p{N}_'’-]*/gu;

const segmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined;

/** Count user-visible characters and locate overflow in UTF-16 DOM offsets. */
export function measureText(text: string, limit = Infinity) {
  if (/^[\x20-\x7e]*$/.test(text)) {
    return { characters: text.length, cutoff: Math.min(limit, text.length) };
  }
  let characters = 0;
  let cutoff = 0;
  for (const part of segmenter?.segment(text) ?? text) {
    const value = typeof part === 'string' ? part : part.segment;
    if (characters < limit) cutoff += value.length;
    if (!/^[\r\n]+$/.test(value)) characters++;
  }
  return { characters, cutoff };
}

/**
 * Words separate on whitespace, except CJK text, where every character is a
 * word and spacing is not used to separate them.
 */
export function countWords(text: string): { cjk: number; other: number } {
  return {
    cjk: text.match(cjkPattern)?.length ?? 0,
    other: text.replace(cjkPattern, ' ').match(wordPattern)?.length ?? 0,
  };
}
