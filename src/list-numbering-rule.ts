import {
  $createListItemNode,
  $createListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import type { ElementTransformer } from '@lexical/markdown';
import type { ListNumbering } from './list-numbering.ts';
import { $setListNumbering } from './list-numbering-set.ts';

/**
 * Typing `a. ` or `i. ` starts a list numbered that way. Only for typing: in
 * Markdown files these are ordinary text.
 */
export const letteredListRule: ElementTransformer = {
  type: 'element',
  dependencies: [ListNode, ListItemNode],
  regExp: /^\s*([ai])\.\s/,
  export: () => null,
  replace: (parent, children, match) => {
    const item = $createListItemNode().append(...children);
    const list = $createListNode('number').append(item);
    $setListNumbering(list, { style: match[1] as ListNumbering });
    parent.replace(list);
    item.select(0, 0);
  },
};
