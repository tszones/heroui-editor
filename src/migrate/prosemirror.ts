import { editorState } from './nodes.ts';
import { ProseMirrorReader } from './prosemirror-blocks.ts';
import type { ProseMirrorNode } from './prosemirror-inline.ts';
import { MigrationReport } from './report.ts';
import {
  isRecord,
  type MigrationOptions,
  type MigrationResult,
} from './types.ts';

function readDocument(input: unknown): readonly ProseMirrorNode[] {
  let data = input;
  while (typeof data === 'string') data = JSON.parse(data);
  const content = isRecord(data) && data.type === 'doc' ? data.content : data;
  if (isRecord(data) && data.type === 'doc' && content === undefined) return [];
  if (
    !Array.isArray(content) ||
    content.some((node) => !isRecord(node) || typeof node.type !== 'string')
  )
    throw new TypeError(
      'Expected a Tiptap or ProseMirror document: { type: "doc", content: [] }'
    );
  return content;
}

/**
 * Converts a saved Tiptap, ProseMirror or Remirror document. Runs anywhere
 * JavaScript runs: no browser, no editor and no copy of Tiptap.
 */
export function fromTiptap(
  input: ProseMirrorNode | readonly ProseMirrorNode[] | string,
  options: MigrationOptions = {}
): MigrationResult {
  const context = { options, report: new MigrationReport() };
  const blocks = new ProseMirrorReader(context).read(readDocument(input));
  return { state: editorState(blocks), notes: context.report.list() };
}
