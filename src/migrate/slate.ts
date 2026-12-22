import { editorState } from './nodes.ts';
import { MigrationReport } from './report.ts';
import { SlateReader } from './slate-blocks.ts';
import { isSlateNode, type SlateNode } from './slate-nodes.ts';
import {
  isRecord,
  type MigrationOptions,
  type MigrationResult,
} from './types.ts';

function readDocument(input: unknown): readonly SlateNode[] {
  let data = input;
  while (typeof data === 'string') data = JSON.parse(data);
  const nodes = isRecord(data) ? (data.children ?? data.value) : data;
  if (!Array.isArray(nodes) || !nodes.every(isSlateNode))
    throw new TypeError(
      'Expected a Slate or Plate value: [{ type: "p", children: [{ text: "" }] }]'
    );
  return nodes;
}

/**
 * Converts a saved Slate or Plate value. Runs anywhere JavaScript runs: no
 * browser, no editor and no copy of Slate.
 */
export function fromSlate(
  input: readonly SlateNode[] | string,
  options: MigrationOptions = {}
): MigrationResult {
  const context = { options, report: new MigrationReport() };
  const blocks = new SlateReader(context).read(readDocument(input));
  return { state: editorState(blocks), notes: context.report.list() };
}
