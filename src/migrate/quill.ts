import { editorState } from './nodes.ts';
import { readQuillBlocks } from './quill-blocks.ts';
import { type QuillDelta, readLines, readOps } from './quill-lines.ts';
import { cellPlace, readTable, startsTable } from './quill-table.ts';
import { MigrationReport } from './report.ts';
import type { JsonNode, MigrationOptions, MigrationResult } from './types.ts';

/**
 * Converts a saved Quill document. Runs anywhere JavaScript runs: no browser,
 * no editor and no copy of Quill.
 */
export function fromQuill(
  input: QuillDelta | string,
  options: MigrationOptions = {}
): MigrationResult {
  const context = { options, report: new MigrationReport() };
  const lines = readLines(readOps(input));
  const blocks: JsonNode[] = [];
  for (let i = 0; i < lines.length; ) {
    const from = i;
    if (startsTable(lines[i]))
      while (i < lines.length && startsTable(lines[i])) i++;
    const cellsFrom = i;
    while (i < lines.length && cellPlace(lines[i].attributes)) i++;
    if (i > cellsFrom) {
      blocks.push(readTable(lines.slice(from, i), context));
      continue;
    }
    if (i > from) continue;
    while (
      i < lines.length &&
      !startsTable(lines[i]) &&
      !cellPlace(lines[i].attributes)
    )
      i++;
    blocks.push(...readQuillBlocks(lines.slice(from, i), context));
  }
  return { state: editorState(blocks), notes: context.report.list() };
}
