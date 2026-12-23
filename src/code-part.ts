import type { LexicalEditor } from 'lexical';
import { $renderCodeLayers, CodeLines } from './code-lines.ts';
import { loadCodeLines, unloadCodeLines } from './code-on-demand.ts';

/** What a code block adds once it is on the page. See `code-on-demand.ts`. */
export { registerCodeColors } from './code-colors.ts';
export { MermaidPreview } from './mermaid-preview.tsx';

export function registerCodeLines(editor: LexicalEditor): () => void {
  const lines = new CodeLines(editor);
  loadCodeLines(editor, lines, $renderCodeLayers);
  const stop = lines.register();
  return () => {
    stop();
    unloadCodeLines(editor, lines);
  };
}
