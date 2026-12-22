import { GetClipboardDataExtension } from '@lexical/clipboard';
import { $getEditor, configExtension } from 'lexical';
import { portableHtml } from './copy-html.ts';
import { $selectionMarkdown } from './copy-text.ts';

/** Copying is never lost to a conversion: the default format takes over. */
function attempt(convert: () => string | null): string | null {
  try {
    return convert();
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** What other applications get when content is copied or dragged out. */
export const copyExtension = configExtension(GetClipboardDataExtension, {
  $exportMimeType: {
    'text/html': [
      (_selection, next) => {
        const html = next();
        return html
          ? (attempt(() => portableHtml($getEditor(), html)) ?? html)
          : html;
      },
    ],
    'text/plain': [
      (selection, next) =>
        attempt(() => $selectionMarkdown($getEditor(), selection)) ?? next(),
    ],
  },
});
