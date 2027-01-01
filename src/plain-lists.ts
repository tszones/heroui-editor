import { getPeerDependencyFromEditor } from '@lexical/extension';
import {
  $insertList,
  type CheckListExtension,
  INSERT_CHECK_LIST_COMMAND,
  ListItemNode,
  ListNode,
  registerList,
} from '@lexical/list';
import { COMMAND_PRIORITY_LOW, defineExtension, mergeRegister } from 'lexical';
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

// The upstream registration bundles the commands with an unconditional
// touchstart cancellation. Bind the public insert command here and let our
// accessible checkboxes own marker presses and keys. A host plugin owns both.
export const checkListExtension = defineExtension({
  name: '@heroui-editor/check-list',
  dependencies: [listExtension],
  register: unlessPresent('@lexical/list/CheckList', (editor) =>
    mergeRegister(
      editor.registerCommand(
        INSERT_CHECK_LIST_COMMAND,
        () => {
          $insertList('check');
          return true;
        },
        COMMAND_PRIORITY_LOW
      ),
      registerChecklistAccessibility(editor, true)
    )
  ),
  // Observe the host's toggle after its listener in either extension order.
  afterRegistration(editor) {
    const peer = getPeerDependencyFromEditor<typeof CheckListExtension>(
      editor,
      '@lexical/list/CheckList'
    );
    return peer ? registerChecklistAccessibility(editor, false) : () => {};
  },
});
