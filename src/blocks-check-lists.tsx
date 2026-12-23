import { INSERT_CHECK_LIST_COMMAND } from '@lexical/list';
import { mergeRegister } from '@lexical/utils';
import { ListChecks } from 'lucide-react';
import { registerAccessibleLists } from './accessible-lists.ts';
import type { BlockKit } from './block-editor-parts.tsx';
import { ListButton } from './block-list-button.tsx';
import { registerCheckListShortcut } from './check-list-shortcut.ts';
import { ChecklistCheckboxLayer } from './checklist-checkboxes.tsx';
import { checkListExtension, listExtension } from './plain-lists.ts';

/** Lists with checkboxes. */
export const checkLists: BlockKit = {
  name: 'checkLists',
  extensions: [listExtension, checkListExtension],
  register: (editor) =>
    mergeRegister(
      registerAccessibleLists(editor),
      registerCheckListShortcut(editor)
    ),
  Tools: () => (
    <ListButton
      type="check"
      icon={ListChecks}
      insert={INSERT_CHECK_LIST_COMMAND}
    />
  ),
  Layer: ChecklistCheckboxLayer,
  markdown: () =>
    import('./block-markdown.ts').then((all) => all.checkListRules),
};
