import { entityLink, entityNodes, keepsWords } from './draft-entities.ts';
import type { DraftBlock, DraftEntity, DraftRange } from './draft-source.ts';
import {
  applyStyle,
  type DraftStyle,
  type TextFormat,
} from './draft-styles.ts';
import { type Piece, type Run, readRuns } from './inline.ts';
import { text } from './nodes.ts';
import { textStyle } from './style.ts';
import type { MigrationContext } from './types.ts';

export interface DraftContext extends MigrationContext {
  entities: ReadonlyMap<string, DraftEntity>;
  styleMap?: Readonly<Record<string, DraftStyle>>;
}

/** Ranges that hold at least one character, as start and end. */
function spans<T extends DraftRange>(
  ranges: readonly T[] | null | undefined,
  size: number
) {
  return (ranges ?? []).flatMap((range) => {
    const start = Math.max(0, Number(range.offset) || 0);
    const end = Math.min(size, start + (Number(range.length) || 0));
    return end > start ? [{ range, start, end }] : [];
  });
}

/** The words and entities of one block, split where a style or link changes. */
export function readLine(
  block: DraftBlock,
  at: string,
  context: DraftContext
): Run[] {
  const characters = Array.from(block.text ?? '');
  const size = characters.length;
  const styles = spans(block.inlineStyleRanges, size);
  const entities = spans(block.entityRanges, size);
  const words = (start: number, end: number) =>
    characters.slice(start, end).join('');

  const formatted = (start: number, end: number) => {
    const format: TextFormat = { marks: [], look: {} };
    for (const { range, ...span } of styles) {
      if (span.start > start || span.end <= start) continue;
      if (!applyStyle(range.style, format, context.styleMap))
        context.report.add('text-format removed', { style: range.style }, at);
    }
    const style = textStyle(format.look, at, context);
    return { value: words(start, end), format, style };
  };
  const plain = (start: number, end: number, value?: string): Piece => {
    const found = formatted(start, end);
    return {
      nodes: text(value ?? found.value, found.format.marks, found.style),
      at,
    };
  };

  const edges = [0, size, ...styles.flatMap(({ start, end }) => [start, end])];
  /** The text from `start` to `end`, one piece for each combination of styles. */
  const stretch = (start: number, end: number): Piece[] => {
    const cuts = edges.filter((edge) => edge > start && edge < end);
    const stops = [...new Set([start, ...cuts, end])].sort((a, b) => a - b);
    return stops
      .slice(1)
      .map((stop, index) => plain(stops[index], stop))
      .filter(({ nodes }) => nodes.length > 0);
  };

  const pieces: Piece[] = [];
  let done = 0;
  for (const { range, start, end } of entities.sort(
    (a, b) => a.start - b.start
  )) {
    // Draft.js allows one entity for each character.
    if (start < done) continue;
    pieces.push(...stretch(done, start));
    done = end;
    const entity = context.entities.get(String(range.key));
    const covered = words(start, end);
    const link = entity && entityLink(entity, covered);
    const found =
      entity && !link ? entityNodes(entity, covered, true, at, context) : null;
    if (typeof found === 'string') pieces.push(plain(start, end, found));
    else if (found) {
      if (keepsWords(entity as DraftEntity) && /[\p{L}\p{N}]/u.test(covered))
        pieces.push(...stretch(start, end));
      pieces.push({ nodes: found, at });
    } else
      pieces.push(...stretch(start, end).map((piece) => ({ ...piece, link })));
  }
  pieces.push(...stretch(done, size));
  return readRuns(pieces, context);
}
