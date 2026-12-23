import { namedSignals } from '@lexical/extension';
import {
  ListItemNode,
  ListNode,
  registerCheckList,
  registerList,
} from '@lexical/list';
import { mergeRegister } from '@lexical/utils';
import { defineExtension } from 'lexical';
import { accessibleListDomExtension } from './accessible-list-dom.ts';
import { registerChecklistAccessibility } from './checklist-accessibility.ts';
import { unlessPresent } from './lexical-peer.ts';

/** Lexical's `ListExtension`. See `lexical-peer.ts`. */
export const listExtension = defineExtension({
  name: '@heroui-editor/list',
  dependencies: [accessibleListDomExtension],
  nodes: () => [ListNode, ListItemNode],
  register: unlessPresent('@lexical/list/List', (editor) =>
    registerList(editor, { restoreNumbering: false })
  ),
});

/** Lexical's `CheckListExtension`. */
export const checkListExtension = defineExtension({
  name: '@heroui-editor/check-list',
  dependencies: [listExtension],
  register: (editor) =>
    mergeRegister(
      unlessPresent('@lexical/list/CheckList', (target) =>
        registerCheckList(
          target,
          namedSignals({ disableTakeFocusOnClick: false })
        )
      )(editor),
      registerChecklistAccessibility(editor)
    ),
});
