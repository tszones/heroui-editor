import { defineExtension } from 'lexical';
import { copyExtension } from './copy.ts';
import { registerLinkPaste } from './link-paste.ts';
import { pasteHtmlExtension } from './paste-html.ts';
import { themeStyleImport } from './text-import.ts';

/** Everything that enters or leaves the editor through the clipboard. */
export const clipboardExtension = defineExtension({
  name: '@heroui-editor/clipboard',
  dependencies: [pasteHtmlExtension, copyExtension],
  html: themeStyleImport,
  // Runs before the editor's Markdown paste, which would read marks in a URL.
  register: registerLinkPaste,
});
