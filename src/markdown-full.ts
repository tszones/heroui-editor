import type { LexicalEditor } from 'lexical';
import { documentParts, readDocumentParts } from './document-parts-store.ts';
import { setMarkdownAccess } from './markdown-registry.ts';

/**
 * The rules of `importMarkdown` and `exportMarkdown`, for an editor that has
 * every block. They come with the parts that copying needs. `BlockEditor` must
 * not reach this file: it would download the parts of all blocks.
 */
export function registerFullMarkdown(editor: LexicalEditor): void {
  setMarkdownAccess(editor, async () => {
    await documentParts.start();
    const parts = readDocumentParts();
    return (
      parts && {
        write: (state) => parts.stateMarkdown(editor, state),
        $read: (text) => parts.$readMarkdown(editor, text),
      }
    );
  });
}
