import { BlockNoteReader } from './blocknote-blocks.ts';
import type { BlockNoteBlock } from './blocknote-props.ts';
import { editorState } from './nodes.ts';
import { MigrationReport } from './report.ts';
import {
  isRecord,
  type MigrationOptions,
  type MigrationResult,
} from './types.ts';

function readDocument(input: unknown): readonly BlockNoteBlock[] {
  let data = input;
  while (typeof data === 'string') data = JSON.parse(data);
  const isBlock = (block: unknown) =>
    isRecord(block) && typeof block.type === 'string' && !('text' in block);
  if (!Array.isArray(data) || !data.every(isBlock))
    throw new TypeError(
      'Expected a BlockNote document: [{ type: "paragraph", content: [] }]'
    );
  return data;
}

/**
 * Converts the blocks of `editor.document`. Runs anywhere JavaScript runs: no
 * browser, no editor and no copy of BlockNote.
 */
export function fromBlockNote(
  input: readonly BlockNoteBlock[] | string,
  options: MigrationOptions = {}
): MigrationResult {
  const context = { options, report: new MigrationReport() };
  const blocks = new BlockNoteReader(context).read(readDocument(input));
  return { state: editorState(blocks), notes: context.report.list() };
}
