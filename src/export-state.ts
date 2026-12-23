import type { LexicalEditor, SerializedEditorState } from 'lexical';
import {
  type PendingExportMode,
  projectExportJson,
} from './export-projection.ts';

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
export function projectedState(
  editor: LexicalEditor,
  { pending = 'final', prepare }: ExportOptions = {}
) {
  const state = editor.getEditorState().toJSON();
  const prepared = prepare ? prepare(state) : state;
  const { json, changed } = projectExportJson(prepared, pending);
  return changed || prepare
    ? editor.parseEditorState(JSON.stringify(json))
    : null;
}
