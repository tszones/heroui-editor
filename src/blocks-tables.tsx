import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { TableExtension } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import { Table } from 'lucide-react';
import {
  BlockButton,
  type BlockKit,
  useEditorValue,
} from './block-editor-parts.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { registerTableArrows } from './table-arrows.ts';
import { registerTableFormat } from './table-format.ts';
import { $selectedCell, insertTable } from './table-insert.ts';
import { TableTools } from './table-tools.tsx';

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
  const [editor] = useLexicalComposerContext();
  return useLexicalEditable() ? <TableTools editor={editor} controls /> : null;
}

/** Tables. Rows and columns are added and removed from their edges. */
export const tables: BlockKit = {
  name: 'tables',
  extensions: [TableExtension],
  register: (editor) =>
    mergeRegister(registerTableFormat(editor), registerTableArrows(editor)),
  Tools: TableButton,
  Layer: TableLayer,
  markdown: () =>
    import('./markdown-blocks.ts').then((all) => [all.tableTransformer]),
};
