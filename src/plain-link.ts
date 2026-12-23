import { namedSignals } from '@lexical/extension';
import { LinkNode, registerLink } from '@lexical/link';
import { defineExtension } from 'lexical';
import { unlessPresent } from './lexical-peer.ts';

/** Lexical's `LinkExtension`. See `lexical-peer.ts`. */
export const linkExtension = defineExtension({
  name: '@heroui-editor/link',
  nodes: () => [LinkNode],
  register: unlessPresent('@lexical/link/Link', (editor) =>
    registerLink(
      editor,
      namedSignals({ attributes: undefined, validateUrl: undefined })
    )
  ),
});
