import { $getRoot, type LexicalEditor } from 'lexical';
import { $sectionsOf } from './section-list.ts';
import type { LinkTarget } from './use-link-search.ts';

const plain = (text: string) => text.normalize('NFKC').toLowerCase().trim();

/**
 * Headings of the document with these words, as targets for a link: every one
 * of them without words. A link to one stays right when the heading is renamed.
 */
export function searchSections(
  editor: LexicalEditor,
  query = ''
): LinkTarget[] {
  const words = plain(query.replace(/^#/, ''));
  return editor
    .getEditorState()
    .read(() => $sectionsOf($getRoot()))
    .flatMap(({ id, text }) =>
      id && plain(text).includes(words) ? [{ url: `#${id}`, title: text }] : []
    );
}
