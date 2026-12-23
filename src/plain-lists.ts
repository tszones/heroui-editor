import { namedSignals } from '@lexical/extension';
import {
  ListItemNode,
  ListNode,
  registerCheckList,
  registerList,
} from '@lexical/list';
import { defineExtension } from 'lexical';
import { unlessPresent } from './lexical-peer.ts';

/** Lexical's `ListExtension`. See `lexical-peer.ts`. */
export const listExtension = defineExtension({
  name: '@heroui-editor/list',
  nodes: () => [ListNode, ListItemNode],
  register: unlessPresent('@lexical/list/List', (editor) =>
    registerList(editor, { restoreNumbering: false })
  ),
});

/** Lexical's `CheckListExtension`. */
export const checkListExtension = defineExtension({
  name: '@heroui-editor/check-list',
  dependencies: [listExtension],
  register: unlessPresent('@lexical/list/CheckList', (editor) =>
    registerCheckList(editor, namedSignals({ disableTakeFocusOnClick: false }))
  ),
});
