import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from '@lexical/markdown';
import { $getRoot, type EditorState, type LexicalEditor } from 'lexical';

import {
  type PendingExportMode,
  projectExportJson,
  projectedInlineState,
  projectedMarkdownState,
} from './export-projection.ts';
import { $normalizeTables } from './html-tables.ts';
import { $sanitizeLinks } from './link-url.ts';
import { protectLiterals } from './markdown-literals.ts';
import { markdownTransformers } from './markdown-transformers.ts';
import { $wrapLooseText } from './root-blocks.ts';
import { removeOversizedTables } from './table-insert.ts';

export interface ExportOptions {
  /** How unresolved suggestions are projected. Defaults to the proposed final. */
  pending?: PendingExportMode;
}

function stateMarkdown(editor: LexicalEditor, state: EditorState): string {
  const literals = protectLiterals(state.toJSON());
  const markdown = (
    literals ? editor.parseEditorState(literals.json) : state
  ).read(() => $convertToMarkdownString(markdownTransformers), { editor });
  return literals ? literals.restore(markdown) : markdown;
}

export function exportMarkdown(
  editor: LexicalEditor,
  options?: ExportOptions
): string {
  return stateMarkdown(
    editor,
    projectedMarkdownState(editor, options?.pending ?? 'final') ??
      editor.getEditorState()
  );
}

/** Markdown for part of a document, such as the copied blocks, as JSON. */
export function exportJsonMarkdown(
  editor: LexicalEditor,
  source: string
): string {
  const state = editor.parseEditorState(source);
  const { json, changed } = projectExportJson(state.toJSON(), 'final');
  return stateMarkdown(editor, changed ? editor.parseEditorState(json) : state);
}

/** Replaces the document with the Markdown source. */
export function importMarkdown(editor: LexicalEditor, source: string): void {
  editor.update(
    () => {
      $convertFromMarkdownString(source, markdownTransformers);
      $sanitizeLinks();
    },
    { discrete: true, tag: 'heroui-editor:import-markdown' }
  );
}

export function exportHtml(
  editor: LexicalEditor,
  options?: ExportOptions
): string {
  const projected = projectedInlineState(editor, options?.pending ?? 'final');
  if (projected)
    return projected.read(() => $generateHtmlFromNodes(editor), { editor });
  return editor.getEditorState().read(() => $generateHtmlFromNodes(editor));
}

/** Final plain text: display blocks joined by blank lines, no marker metadata. */
export function exportText(
  editor: LexicalEditor,
  options?: ExportOptions
): string {
  const projected = projectedInlineState(editor, options?.pending ?? 'final');
  if (projected)
    return projected.read(() => $getRoot().getTextContent(), { editor });
  return editor.getEditorState().read(() => $getRoot().getTextContent());
}

/**
 * Replaces the document with parsed HTML. This is the path for content that
 * comes from a CMS, a paste handler, or any source that is not Markdown.
 */
export function importHtml(editor: LexicalEditor, source: string): void {
  const dom = new DOMParser().parseFromString(source, 'text/html');
  removeOversizedTables(dom);

  editor.update(
    () => {
      $normalizeTables(dom);
      const nodes = $generateNodesFromDOM(editor, dom);
      const root = $getRoot();
      root.clear();
      root.append(...$wrapLooseText(nodes));
      $sanitizeLinks();
    },
    { discrete: true, tag: 'heroui-editor:import-html' }
  );
}
