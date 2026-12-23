import { HeadingAnnounceExtension } from '@lexical/rich-text';
import { configExtension, defineExtension } from 'lexical';
import { plainRichTextExtension } from './plain-rich-text.ts';

/** Lexical announces headings in English. `EditorAccess` uses our messages. */
export const richTextExtension = defineExtension({
  name: '@heroui-editor/rich-text',
  dependencies: [
    plainRichTextExtension,
    configExtension(HeadingAnnounceExtension, { disabled: true }),
  ],
});
