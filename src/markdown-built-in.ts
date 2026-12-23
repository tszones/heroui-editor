import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from '@lexical/markdown';
import type { LexicalEditor } from 'lexical';
import { withFootnotes } from './footnote-markdown.ts';
import { inlineReferences } from './markdown-references.ts';
import type { MarkdownAccess } from './markdown-registry.ts';
import { markdownTransformers } from './markdown-transformers.ts';
import { $sanitizeLinks } from './sanitize-links.ts';

/**
 * Markdown for a Lexical composer of somebody's own, without blocks made with
 * `defineBlock`. `document-io.ts` knows those too, but it needs their toolbars,
 * and a bundler then puts parts of them in the first download of `BlockEditor`.
 */
export function builtInMarkdown(editor: LexicalEditor): MarkdownAccess {
  const rules = markdownTransformers.filter(
    (rule) => !('dependencies' in rule) || editor.hasNodes(rule.dependencies)
  );
  return {
    write: (state) =>
      state.read(() => $convertToMarkdownString(rules), { editor }),
    $read: (text) => {
      withFootnotes(editor, text, (source) => {
        $convertFromMarkdownString(inlineReferences(source), rules);
      });
      $sanitizeLinks();
    },
  };
}
