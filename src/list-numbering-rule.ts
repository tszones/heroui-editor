import {
  $createListItemNode,
  $createListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import type { ElementTransformer } from '@lexical/markdown';
import type { ListNumbering } from './list-numbering.ts';
import { $setListNumbering } from './list-numbering-set.ts';

const styles: Record<string, ListNumbering> = {
  'a.': 'a',
  'i.': 'i',
  '(1)': '(1)',
  '（1）': '(1)',
  '一、': '一',
};

/**
 * Typing `a. `, `i. `, `(1) ` or `一、 ` starts a list numbered that way. Only for typing: in
 * Markdown files these are ordinary text.
 */
export const letteredListRule: ElementTransformer = {
  type: 'element',
  dependencies: [ListNode, ListItemNode],
  regExp: /^\s*([ai]\.|\(1\)|（1）|一、)\s/,
  export: () => null,
  replace: (parent, children, match) => {
    const item = $createListItemNode().append(...children);
    const list = $createListNode('number').append(item);
    $setListNumbering(list, { style: styles[match[1] ?? ''] });
    parent.replace(list);
    item.select(0, 0);
  },
};
