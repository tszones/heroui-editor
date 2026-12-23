import { DraftReader } from './draft-blocks.ts';
import { type DraftDocument, readDocument } from './draft-source.ts';
import type { DraftStyle } from './draft-styles.ts';
import { editorState } from './nodes.ts';
import { MigrationReport } from './report.ts';
import type { MigrationOptions, MigrationResult } from './types.ts';

export interface DraftOptions extends MigrationOptions {
  /** The `customStyleMap` of the old editor, for the names of its own styles. */
  customStyleMap?: Readonly<Record<string, DraftStyle>>;
}

/**
 * Converts what `convertToRaw` returned. Runs anywhere JavaScript runs: no
 * browser, no editor and no copy of Draft.js.
 */
export function fromDraft(
  input: DraftDocument | string,
  options: DraftOptions = {}
): MigrationResult {
  const { blocks, entities } = readDocument(input);
  const report = new MigrationReport();
  const styleMap = options.customStyleMap;
  const context = { options, report, entities, styleMap };
  const state = editorState(new DraftReader(context).read(blocks));
  return { state, notes: report.list() };
}
