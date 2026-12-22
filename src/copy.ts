import { GetClipboardDataExtension } from '@lexical/clipboard';
import { $getEditor, type BaseSelection, configExtension } from 'lexical';
import { readBlockClipboard } from './block-clipboard.ts';
import { portableHtml } from './copy-html.ts';
import { $selectionMarkdown } from './copy-text.ts';
import { $wholeBlock } from './copy-whole.ts';

/** Copying is never lost to a conversion: the default format takes over. */
function attempt(convert: () => string | null): string | null {
  try {
    return convert();
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** The format with the block itself, when it is all there is and all selected. */
function $wholeBlockAs(
  type: 'application/x-lexical-editor' | 'text/html',
  selection: BaseSelection | null
): string | null {
  return attempt(() => {
    const block = $wholeBlock(selection);
    return block
      ? readBlockClipboard($getEditor(), [block.getKey()])[type]
      : null;
  });
}

/** What other applications get when content is copied or dragged out. */
export const copyExtension = configExtension(GetClipboardDataExtension, {
  $exportMimeType: {
    'application/x-lexical-editor': [
      (selection, next) =>
        $wholeBlockAs('application/x-lexical-editor', selection) ?? next(),
    ],
    'text/html': [
      (selection, next) => {
        const html = $wholeBlockAs('text/html', selection) ?? next();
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
