import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from '@lexical/markdown';
import { $getRoot, type LexicalEditor } from 'lexical';

import { markdownTransformers } from './markdown-transformers.ts';

export function exportMarkdown(editor: LexicalEditor): string {
  return editor
    .getEditorState()
    .read(() => $convertToMarkdownString(markdownTransformers));
}

/** Replaces the document with the Markdown source. */
export function importMarkdown(editor: LexicalEditor, source: string): void {
  editor.update(
    () => $convertFromMarkdownString(source, markdownTransformers),
    { tag: 'heroui-editor:import-markdown' }
  );
}

export function exportHtml(editor: LexicalEditor): string {
  return editor.getEditorState().read(() => $generateHtmlFromNodes(editor));
}

/**
 * Replaces the document with parsed HTML. This is the path for content that
 * comes from a CMS, a paste handler, or any source that is not Markdown.
 */
export function importHtml(editor: LexicalEditor, source: string): void {
  const dom = new DOMParser().parseFromString(source, 'text/html');

  editor.update(
    () => {
      const nodes = $generateNodesFromDOM(editor, dom);
      const root = $getRoot();
      root.clear();
      root.append(...nodes);
    },
    { tag: 'heroui-editor:import-html' }
  );
}
