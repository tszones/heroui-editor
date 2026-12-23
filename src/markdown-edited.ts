import type { LexicalEditor } from 'lexical';
import { markdownRules } from './defined-markdown.ts';
import type { MarkdownExportOptions } from './document-io.ts';
import { projectedState } from './export-state.ts';
import { figureTransformer } from './image-markdown-figure.ts';
import { readFile, toLines, withoutEnd } from './markdown-edited-file.ts';
import { joinEntries } from './markdown-edited-join.ts';
import { editBlock, restoreTags } from './markdown-edited-lines.ts';
import { placeBlocks } from './markdown-edited-places.ts';
import { frontMatterOf } from './markdown-front-matter.ts';
import { plainOf } from './markdown-match.ts';
import { otherForms } from './markdown-other-forms.ts';
import { type Piece, readPieces, writeBlocks } from './markdown-pieces.ts';

/**
 * Markdown for a file that already exists: `original` with the changes made in
 * the editor. A block nobody changed keeps its exact text, and so do the empty
 * lines, the settings at the top, and what the editor has no block for, such
 * as the address lines of links. In a changed list, table or paragraph, only
 * the changed lines are written again.
 */
export function exportEditedMarkdown(
  editor: LexicalEditor,
  original: string,
  options?: MarkdownExportOptions
): string {
  const known = markdownRules(editor);
  const rules = {
    read: [...otherForms, ...known],
    write: options?.images === 'html' ? [figureTransformer, ...known] : known,
  };
  const state = projectedState(editor, options) ?? editor.getEditorState();
  const now = writeBlocks(editor, state, rules.write).filter((text) =>
    text.trim()
  );
  const textsOf = (text: string) =>
    readPieces(editor, text, rules).flatMap(({ texts }) => texts.map(plainOf));

  let head = frontMatterOf(original) || (/^\uFEFF/.exec(original)?.[0] ?? '');
  const mark = head.replace(/^\uFEFF/, '').slice(0, 3);
  let file = readFile(editor, original.slice(head.length), rules);
  // The page can also show the settings at the top as text.
  if (mark && now[0]?.startsWith(mark) && file.pieces[0]?.texts[0] !== now[0]) {
    head = head.startsWith('\uFEFF') ? '\uFEFF' : '';
    file = readFile(editor, original.slice(head.length), rules);
  }
  const { pieces, lines, end } = file;
  const addresses = file.gaps.concat(
    pieces.flatMap(({ asides }) => asides.map((line) => lines[line]))
  );
  const context = `\n\n${toLines(addresses.filter((gap) => gap.trim()).join('\n\n'))}`;
  const isRight = (text: string, after: string) => {
    const texts = textsOf(text + context);
    return texts.length === 1 && texts[0] === plainOf(after);
  };
  const sourceOf = ({ from, to, asides }: Piece) =>
    withoutEnd(
      lines
        .slice(from, to)
        .filter((_, index) => !asides.includes(from + index))
        .join('')
    );
  const write = (own: readonly Piece[], after: string): string => {
    if (own.length === 0) return after;
    const source = toLines(own.map(sourceOf).join('\n'));
    const before = own.flatMap(({ texts }) => texts).join('\n');
    const text =
      [true, false]
        .map((words) => editBlock({ source, before, after }, words))
        .concat(after)
        .flatMap((text) => (text === null ? [] : [restoreTags(text, source)]))
        .find((text) => isRight(text, after)) ?? after;
    const asides = own.flatMap((piece) =>
      piece.asides.map((line) => withoutEnd(lines[line]))
    );
    return asides.length > 0 ? `${text}\n\n${asides.join('\n')}` : text;
  };
  const places = placeBlocks(pieces, now.map(plainOf));
  const entries = places.map((place, index) => {
    const own = place.pieces.map((at) => pieces[at]);
    const text = place.isKept
      ? withoutEnd(lines.slice(own[0].from, own[0].to).join(''))
      : write(own, now[index]).replaceAll('\n', end);
    const [first = -1] = place.pieces;
    return { ...place, first, last: place.pieces.at(-1) ?? -1, text };
  });
  const output = joinEntries(entries, file, false);
  if (entries.every(({ isKept }) => isKept)) return head + output;
  const found = textsOf(toLines(output));
  const isSame =
    found.length === now.length &&
    found.every((text, at) => text === plainOf(now[at]));
  return head + (isSame ? output : joinEntries(entries, file, true));
}
