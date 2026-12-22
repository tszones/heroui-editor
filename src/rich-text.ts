import {
  HeadingAnnounceExtension,
  RichTextExtension,
} from '@lexical/rich-text';
import { configExtension, defineExtension } from 'lexical';

/** Lexical announces headings in English. `EditorAccess` uses our messages. */
export const richTextExtension = defineExtension({
  name: '@heroui-editor/rich-text',
  dependencies: [
    RichTextExtension,
    configExtension(HeadingAnnounceExtension, { disabled: true }),
  ],
});
