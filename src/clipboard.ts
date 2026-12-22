import { ClipboardImportExtension } from '@lexical/clipboard';
import { mergeRegister } from '@lexical/utils';
import { configExtension, defineExtension } from 'lexical';
import { registerClipboardOnDemand } from './clipboard-on-demand.ts';
import { copyExtension } from './copy.ts';
import { readDocumentParts } from './document-parts-store.ts';
import { registerLinkPaste } from './link-paste.ts';
import { registerRootLine } from './root-blocks.ts';
import { themeStyleImport } from './text-import.ts';

const pasteHtmlExtension = configExtension(ClipboardImportExtension, {
  $importMimeType: {
    'text/html': [
      (html, selection, $next, data) =>
        readDocumentParts()?.$importHtml(html, selection, $next, data) ??
        $next(),
    ],
  },
});

/** Everything that enters or leaves the editor through the clipboard. */
export const clipboardExtension = defineExtension({
  name: '@heroui-editor/clipboard',
  dependencies: [pasteHtmlExtension, copyExtension],
  html: themeStyleImport,
  // Links go before the editor's Markdown paste, which would read marks in a URL.
  register: (editor) =>
    mergeRegister(
      registerLinkPaste(editor),
      registerRootLine(editor),
      registerClipboardOnDemand(editor)
    ),
});
