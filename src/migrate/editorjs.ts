import { EditorJsReader } from './editorjs-blocks.ts';
import {
  type EditorJsBlock,
  type EditorJsDocument,
  isEditorJsBlock,
} from './editorjs-props.ts';
import { editorState } from './nodes.ts';
import { MigrationReport } from './report.ts';
import {
  isRecord,
  type MigrationOptions,
  type MigrationResult,
} from './types.ts';

function readDocument(input: unknown): readonly EditorJsBlock[] {
  let data = input;
  while (typeof data === 'string') data = JSON.parse(data);
  const blocks = isRecord(data) ? data.blocks : data;
  if (!Array.isArray(blocks) || !blocks.every(isEditorJsBlock))
    throw new TypeError(
      'Expected Editor.js data: { blocks: [{ type: "paragraph", data: {} }] }'
    );
  return blocks;
}

/**
 * Converts what `editor.save()` returned. Runs anywhere JavaScript runs: no
 * browser, no editor and no copy of Editor.js.
 */
export function fromEditorJs(
  input: EditorJsDocument | readonly EditorJsBlock[] | string,
  options: MigrationOptions = {}
): MigrationResult {
  const context = { options, report: new MigrationReport() };
  const blocks = new EditorJsReader(context).read(readDocument(input));
  return { state: editorState(blocks), notes: context.report.list() };
}
