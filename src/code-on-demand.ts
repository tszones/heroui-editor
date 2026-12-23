import type { LexicalEditor, NodeKey } from 'lexical';
import type { CodeLines } from './code-lines.ts';
import { demandStore } from './demand-store.ts';
import { isOffline } from './online.ts';

/** Prism with its languages, and diagrams. Asked for by the first code block. */
export const codePart = demandStore(() => import('./code-part.ts'));

/** Mermaid arrives together with the part that draws with it, not after it. */
export const warmMermaid = () => {
  if (!isOffline()) import('mermaid').catch(() => {});
};

type RenderCodeLayers = (
  editor: LexicalEditor,
  key: NodeKey,
  element: HTMLElement
) => void;

let loadedRender: RenderCodeLayers | null = null;
const linesOf = new WeakMap<LexicalEditor, CodeLines>();

export function loadCodeLines(
  editor: LexicalEditor,
  lines: CodeLines,
  render: RenderCodeLayers
): void {
  linesOf.set(editor, lines);
  loadedRender = render;
}

export function unloadCodeLines(editor: LexicalEditor, lines: CodeLines): void {
  if (linesOf.get(editor) === lines) linesOf.delete(editor);
}

export const codeLinesFor = (editor: LexicalEditor): CodeLines | undefined =>
  linesOf.get(editor);

export function renderCodeLayers(
  editor: LexicalEditor,
  key: NodeKey,
  element: HTMLElement
): void {
  loadedRender?.(editor, key, element);
}
