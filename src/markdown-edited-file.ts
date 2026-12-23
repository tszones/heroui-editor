import type { LexicalEditor } from 'lexical';
import { type Piece, type PieceRules, readPieces } from './markdown-pieces.ts';

/** A file in lines that keep their own line ends. */
export interface MarkdownFile {
  lines: string[];
  end: string;
  pieces: Piece[];
  /** What stands before, between and after the pieces. */
  gaps: string[];
}

export const withoutEnd = (text: string) => text.replace(/(?:\r\n|\r|\n)$/, '');
export const toLines = (text: string) => text.replace(/\r\n?/g, '\n');

export function readFile(
  editor: LexicalEditor,
  source: string,
  rules: PieceRules
): MarkdownFile {
  const lines = source.match(/[^\r\n]*(?:\r\n|\r|\n)|[^\r\n]+$/g) ?? [];
  const end = /\r\n|\r|\n/.exec(source)?.[0] ?? '\n';
  const pieces = readPieces(editor, toLines(source), rules);
  const gaps: string[] = [];
  let line = 0;
  let before = '';
  for (const { from, to } of pieces) {
    gaps.push(before + lines.slice(line, from).join(''));
    const last = lines[to - 1] ?? '';
    before = last.slice(withoutEnd(last).length);
    line = to;
  }
  gaps.push(before + lines.slice(line).join(''));
  return { lines, end, pieces, gaps };
}
