import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey, type NodeKey } from 'lexical';
import { useRef, useSyncExternalStore } from 'react';
import { $tableFigures, type TableColumn } from './table-figures.ts';

/** Columns of a table with their header, sum and focus mark. */
export function useTableColumns(blockKey: NodeKey): readonly TableColumn[] {
  const [editor] = useLexicalComposerContext();
  const cache = useRef<{ id: string; columns: TableColumn[] }>({
    id: '[]',
    columns: [],
  });
  const read = () => {
    const columns = editor.getEditorState().read(() => {
      const table = $getNodeByKey(blockKey);
      return table ? $tableFigures(table).columns : [];
    });
    const id = JSON.stringify(columns);
    if (cache.current.id !== id) cache.current = { id, columns };
    return cache.current.columns;
  };
  return useSyncExternalStore(
    (notify) => editor.registerUpdateListener(notify),
    read,
    read
  );
}
