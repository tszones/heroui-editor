import { mergeRegister } from '@lexical/utils';
import { defineExtension } from 'lexical';
import { registerWholeBlockPaste } from './block-paste.ts';
import { copyExtension } from './copy.ts';
import { registerLinkPaste } from './link-paste.ts';
import { pasteHtmlExtension } from './paste-html.ts';
import { registerBlockPaste } from './paste-insert.ts';
import { registerRootLine } from './root-blocks.ts';
import { themeStyleImport } from './text-import.ts';

/** Everything that enters or leaves the editor through the clipboard. */
export const clipboardExtension = defineExtension({
  name: '@heroui-editor/clipboard',
  dependencies: [pasteHtmlExtension, copyExtension],
  html: themeStyleImport,
  // Links go before the editor's Markdown paste, which would read marks in a URL.
  register: (editor) =>
    mergeRegister(
      registerLinkPaste(editor),
      registerWholeBlockPaste(editor),
      registerBlockPaste(editor),
      registerRootLine(editor)
    ),
});
