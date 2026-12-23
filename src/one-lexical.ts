import { CodeNode } from '@lexical/code';
import { ListNode } from '@lexical/list';
import { HeadingNode } from '@lexical/rich-text';
import { TableNode } from '@lexical/table';
import { ElementNode } from 'lexical';

const guide = 'https://heroui-editor.tszones.com/docs/installation#fix-setup';

/**
 * In a project with an older Lexical, npm, yarn and bun can install several
 * copies of ours that do not know each other. Lexical would fail with a message
 * about extension names, so this one says what to do.
 */
export function assertOneLexical(
  nodes: readonly { prototype: object }[] = [
    CodeNode,
    ListNode,
    HeadingNode,
    TableNode,
  ]
) {
  if (nodes.every(({ prototype }) => prototype instanceof ElementNode)) return;
  throw new Error(
    `[heroui-editor] This project uses another version of Lexical, and ours was installed in several copies that do not work together. Update \`lexical\` and the \`@lexical/*\` packages to 0.47 or newer, with \`@lexical/react\` among them. ${guide}`
  );
}
