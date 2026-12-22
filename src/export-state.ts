import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { type PendingExportMode, projectJson } from './export-projection.ts';

/** How a document is changed on its way out. The editor keeps its own. */
export interface ExportOptions {
  /** How unresolved suggestions are projected. Defaults to the proposed final. */
  pending?: PendingExportMode;
  /**
   * Gets a copy of the document and returns the one to export, for example with
   * placeholders filled in.
   */
  prepare?: (document: SerializedEditorState) => SerializedEditorState;
}

/** A throwaway EditorState from the same editor keeps the host's node registry. */
function projectedState(
  editor: LexicalEditor,
  { pending = 'final', prepare }: ExportOptions,
  coalesceLists: boolean
) {
  const state = editor.getEditorState().toJSON();
  const prepared = prepare ? prepare(state) : state;
  const { json, changed } = projectJson(prepared, pending, coalesceLists);
  return changed || prepare
    ? editor.parseEditorState(JSON.stringify(json))
    : null;
}

export function projectedInlineState(
  editor: LexicalEditor,
  options: ExportOptions = {}
) {
  return projectedState(editor, options, false);
}

/**
 * Markdown projection. Adjacent same-type lists are joined first so a pending
 * list insert stays in the surrounding list instead of splitting it.
 */
export function projectedMarkdownState(
  editor: LexicalEditor,
  options: ExportOptions = {}
) {
  return projectedState(editor, options, true);
}
