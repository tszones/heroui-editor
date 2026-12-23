import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { mergeRegister } from '@lexical/utils';
import { Table } from 'lucide-react';
import {
  BlockButton,
  type BlockKit,
  useEditorValue,
} from './block-editor-parts.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { tableExtension } from './plain-table.ts';
import { registerTableArrows } from './table-arrows.ts';
import { registerTableFormat } from './table-format.ts';
import { $selectedCell } from './table-insert.ts';
import { insertTable } from './table-insert-command.ts';
import { registerTableTab } from './table-tab.ts';
import { TableTools } from './table-tools.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

function TableButton() {
  const { table } = useEditorMessages();
  return (
    <BlockButton
      icon={Table}
      label={table.insert}
      isDisabled={useEditorValue(() => $selectedCell() !== null)}
      onPress={(editor) => insertTable(editor)}
    />
  );
}

function TableLayer() {
  const editor = useEditorComposer();
  return useLexicalEditable() ? <TableTools editor={editor} controls /> : null;
}

/** Tables. Rows and columns are added and removed from their edges. */
export const tables: BlockKit = {
  name: 'tables',
  extensions: [tableExtension],
  register: (editor) =>
    mergeRegister(
      registerTableFormat(editor),
      registerTableArrows(editor),
      registerTableTab(editor)
    ),
  Tools: TableButton,
  Layer: TableLayer,
  markdown: () =>
    import('./markdown-blocks.ts').then((all) => [all.tableTransformer]),
};
