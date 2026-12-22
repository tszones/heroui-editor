import { CodeNode } from '@lexical/code';
import { ListNode } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { QuoteNode } from '@lexical/rich-text';
import { TableNode } from '@lexical/table';
import type { Klass, LexicalEditor, LexicalNode } from 'lexical';
import { blockSlots, slotNames } from './block-slots.ts';
import { CalloutNode } from './callout-node.ts';
import { CodeGroupNode } from './code-group-node.ts';
import { EmbedNode } from './embed-node.tsx';
import { ImageNode } from './image-node.tsx';
import { SplitBlockNode } from './split-block.ts';

/** Node classes that can carry a style. Lists and regions depend on their type. */
export const styledNodes: Klass<LexicalNode>[] = [
  TableNode,
  CodeNode,
  CodeGroupNode,
  QuoteNode,
  ListNode,
  HorizontalRuleNode,
  SplitBlockNode,
  ImageNode,
  EmbedNode,
  CalloutNode,
];

/**
 * Tested per node, because naming a class here would require every host to
 * register it.
 */
export const isStyledNode = (node: LexicalNode): node is LexicalNode =>
  styledNodes.some((klass) => node instanceof klass);

/** Forgets the slots of blocks that left the document. */
export const dropSlots = (editor: LexicalEditor) =>
  styledNodes
    .filter((klass) => editor.hasNodes([klass]))
    .map((klass) =>
      editor.registerMutationListener(klass, (mutations) => {
        for (const [key, change] of mutations)
          if (change === 'destroyed')
            for (const name of slotNames)
              blockSlots(editor, name).set(key, null);
      })
    );
