import { linesIn } from './markdown-edited-lines.ts';
import { originsOf, plainOf } from './markdown-match.ts';
import type { Piece } from './markdown-pieces.ts';

export interface Place {
  /** In the order of the file. Empty for a new block. */
  pieces: number[];
  isKept: boolean;
}

/** Two lists become one when what stood between them is deleted. */
function joinedPieces(
  pieces: readonly Piece[],
  piece: number,
  used: Set<number>,
  text: string
): number[] {
  const now = new Set(linesIn(text));
  const isInside = ({ texts }: Piece) => {
    const lines = texts.flatMap(linesIn);
    return lines.filter((line) => now.has(line)).length * 2 > lines.length;
  };
  const found = [piece];
  for (const step of [-1, 1])
    for (let at = piece + step; pieces[at] && !used.has(at); at += step)
      if (isInside(pieces[at])) {
        found.push(at);
        used.add(at);
      }
  return found.sort((a, b) => a - b);
}

/** The pieces of the file that each block of the document comes from. */
export function placeBlocks(
  pieces: readonly Piece[],
  now: readonly string[]
): Place[] {
  const texts = pieces.flatMap((piece) => piece.texts.map(plainOf));
  const owners = pieces.flatMap(({ texts }, index) => texts.map(() => index));
  const places = originsOf(texts, now).map(({ from, isSame }) => {
    const piece = from < 0 ? -1 : owners[from];
    // Lines that became several blocks stay only when all of those do.
    const isWhole = piece < 0 || pieces[piece].texts.length === 1;
    return { piece: isWhole ? piece : -1, isKept: isWhole && isSame };
  });
  const used = new Set(places.map(({ piece }) => piece));
  return places.map(({ piece, isKept }, index) => ({
    isKept,
    pieces:
      isKept || piece < 0
        ? [piece].filter((at) => at >= 0)
        : joinedPieces(pieces, piece, used, now[index]),
  }));
}
