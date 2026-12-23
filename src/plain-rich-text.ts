import { DragonExtension } from '@lexical/dragon';
import {
  NormalizeInlineElementsExtension,
  NormalizeTripleClickSelectionExtension,
} from '@lexical/extension';
import { HeadingNode, QuoteNode, registerRichText } from '@lexical/rich-text';
import { defineExtension } from 'lexical';
import { unlessPresent } from './lexical-peer.ts';

/** Lexical's `RichTextExtension`. See `lexical-peer.ts`. */
export const plainRichTextExtension = defineExtension({
  name: '@heroui-editor/plain-rich-text',
  conflictsWith: ['@lexical/plain-text'],
  dependencies: [
    DragonExtension,
    NormalizeInlineElementsExtension,
    NormalizeTripleClickSelectionExtension,
  ],
  nodes: () => [HeadingNode, QuoteNode],
  register: unlessPresent('@lexical/rich-text', (editor) =>
    registerRichText(editor)
  ),
});
