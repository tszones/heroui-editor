import {
  registerTablePlugin,
  registerTableSelectionObserver,
  setScrollableTablesActive,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import { defineExtension } from 'lexical';
import { unlessPresent } from './lexical-peer.ts';

/** Lexical's `TableExtension`. See `lexical-peer.ts`. */
export const tableExtension = defineExtension({
  name: '@heroui-editor/table',
  nodes: () => [TableNode, TableRowNode, TableCellNode],
  register: unlessPresent('@lexical/table/Table', (editor) => {
    setScrollableTablesActive(editor, true);
    return mergeRegister(
      registerTablePlugin(editor),
      // A table may gain its totals just before unmount. Disconnect its DOM
      // observer before the queued mutation can look up a detached table.
      editor.registerRootListener((root) =>
        root ? registerTableSelectionObserver(editor, true) : undefined
      )
    );
  }),
});
