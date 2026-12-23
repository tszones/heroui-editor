import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from '@lexical/markdown';
import { $getRoot, type EditorState, type LexicalEditor } from 'lexical';
import { provideBlockHtml } from './block-html-rules.ts';
import { generated } from './block-style-html.ts';
import { markdownRules } from './defined-markdown.ts';
import { projectExportJson } from './export-projection.ts';
import { type ExportOptions, projectedState } from './export-state.ts';
import { $footnotesOf, $setFootnoteLook } from './footnote-data.ts';
import { footnoteHtmlOf, takeFootnoteHtml } from './footnote-html.ts';
import { footnoteMarkdown, withFootnotes } from './footnote-markdown.ts';
import { $repairImport } from './html-repair.ts';
import { $normalizeTables } from './html-tables.ts';
import { figureTransformer } from './image-markdown-figure.ts';
import { frontMatterOf } from './markdown-front-matter.ts';
import { protectLiterals } from './markdown-literals.ts';
import { otherForms } from './markdown-other-forms.ts';
import { inlineReferences } from './markdown-references.ts';
import { labelCode } from './paste-code.ts';
import { $wrapLooseText } from './root-blocks.ts';
import { $sanitizeLinks } from './sanitize-links.ts';
import { removeOversizedTables } from './table-too-large.ts';

export type { ExportOptions } from './export-state.ts';

export interface MarkdownExportOptions extends ExportOptions {
  /**
   * Markdown has no width or alignment for images. `'html'` writes an image
   * that has one, or a caption or a link, as a line with a `<figure>`;
   * `importMarkdown` reads it back. Needs a browser. Defaults to `'markdown'`.
   */
  images?: 'markdown' | 'html';
}

/** Markdown of any state of this editor, also an older one. */
export function stateMarkdown(
  editor: LexicalEditor,
  state: EditorState,
  rules = markdownRules(editor)
): string {
  const literals = protectLiterals(state.toJSON());
  const markdown = (
    literals ? editor.parseEditorState(literals.json) : state
  ).read(() => $convertToMarkdownString(rules), { editor });
  const restored = literals ? literals.restore(markdown) : markdown;
  return `${restored}${footnoteMarkdown(editor, state)}`;
}

export function exportMarkdown(
  editor: LexicalEditor,
  options?: MarkdownExportOptions
): string {
  return stateMarkdown(
    editor,
    projectedState(editor, options) ?? editor.getEditorState(),
    options?.images === 'html'
      ? [figureTransformer, ...markdownRules(editor)]
      : undefined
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

export interface MarkdownImportOptions {
  /**
   * Settings between `---` at the top of a file come in as text. `false` leaves
   * them out, and `exportEditedMarkdown` writes them back. @default true
   */
  frontMatter?: boolean;
}

/** Markdown for blocks this editor does not have comes in as plain text. */
export function $readMarkdown(editor: LexicalEditor, source: string): void {
  const rules = [...otherForms, ...markdownRules(editor)].filter(
    (rule) => !('dependencies' in rule) || editor.hasNodes(rule.dependencies)
  );
  withFootnotes(editor, source, (text) => {
    $convertFromMarkdownString(inlineReferences(text), rules);
  });
  $sanitizeLinks();
}

/** Replaces the document with the Markdown source. */
export function importMarkdown(
  editor: LexicalEditor,
  source: string,
  { frontMatter = true }: MarkdownImportOptions = {}
): void {
  const text = source
    .slice(frontMatter ? 0 : frontMatterOf(source).length)
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n');
  editor.update(() => $readMarkdown(editor, text), {
    discrete: true,
    tag: 'heroui-editor:import-markdown',
  });
}

export function exportHtml(
  editor: LexicalEditor,
  options?: ExportOptions
): string {
  provideBlockHtml();
  const projected = projectedState(editor, options);
  const state = projected ?? editor.getEditorState();
  const html = state.read(() => $generateHtmlFromNodes(editor), { editor });
  return `${html}${footnoteHtmlOf(editor, state)}`;
}

/** Final plain text: display blocks joined by blank lines, no marker metadata. */
export function exportText(
  editor: LexicalEditor,
  options?: ExportOptions
): string {
  const projected = projectedState(editor, options);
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
  // The styles write these again. Without them only white space would be left.
  for (const element of dom.querySelectorAll(`[${generated}]`))
    element.remove();
  labelCode(dom);

  const look = takeFootnoteHtml(dom);
  editor.update(
    () => {
      $normalizeTables(dom);
      provideBlockHtml();
      const nodes = $generateNodesFromDOM(editor, dom);
      const root = $getRoot();
      root.clear();
      root.append(...$wrapLooseText(nodes));
      if (look) $setFootnoteLook(look);
      else if ($footnotesOf(root).length > 0) $setFootnoteLook('end');
      $repairImport();
      $sanitizeLinks();
    },
    { discrete: true, tag: 'heroui-editor:import-html' }
  );
}
