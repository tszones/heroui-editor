import { GetClipboardDataExtension } from '@lexical/clipboard';
import { $getEditor, type BaseSelection, configExtension } from 'lexical';
import { WHOLE_BLOCKS } from './block-clipboard.ts';
import { readDocumentParts } from './document-parts-store.ts';

/** Copying is never lost to a conversion: the default format takes over. */
function attempt(convert: () => string | null | undefined) {
  try {
    return convert();
  } catch (error) {
    console.error('[heroui-editor] copy conversion failed', error);
    return null;
  }
}

/** The format with the block itself, when it is all there is and all selected. */
function $wholeBlockAs(
  type: 'application/x-lexical-editor' | 'text/html',
  selection: BaseSelection | null
) {
  return attempt(
    () => readDocumentParts()?.$copyWholeBlock($getEditor(), selection)?.[type]
  );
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
        const block = $wholeBlockAs('text/html', selection);
        // Ready for other programs already, and pasted where the caret is.
        if (block) return block.replace(WHOLE_BLOCKS, '');
        const html = next();
        if (!html) return html;
        const portable = () =>
          readDocumentParts()?.portableHtml($getEditor(), html);
        return attempt(portable) ?? html;
      },
    ],
    'text/plain': [
      (selection, next) =>
        attempt(() =>
          readDocumentParts()?.$selectionText($getEditor(), selection)
        ) ?? next(),
    ],
  },
});
