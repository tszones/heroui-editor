import type { LexicalEditor, NodeKey } from 'lexical';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { $rowOf } from './image-row.ts';
import type { RowImage } from './image-row-math.ts';
import { $getImageNode } from './image-select-query.ts';

export interface ImageRow {
  keys: NodeKey[];
  images: RowImage[];
  /** The image that was asked about. */
  index: number;
}

function readRow(editor: LexicalEditor, key: NodeKey | null): string {
  return editor.getEditorState().read(() => {
    const image = key ? $getImageNode(key) : null;
    const row = image ? $rowOf(image) : [];
    if (!image || row.length < 2) return '';
    return JSON.stringify({
      keys: row.map((member) => member.getKey()),
      images: row.map((member) => {
        const { width, height, rowShare } = member.getImage();
        return { width, height, rowShare };
      }),
      index: row.findIndex((member) => member.is(image)),
    } satisfies ImageRow);
  });
}

/** The images beside this one, or null when it stands alone. */
export function useImageRow(
  editor: LexicalEditor,
  key: NodeKey | null
): ImageRow | null {
  const subscribe = useCallback(
    (notify: () => void) => editor.registerUpdateListener(notify),
    [editor]
  );
  const row = useSyncExternalStore(
    subscribe,
    () => readRow(editor, key),
    () => ''
  );
  return useMemo(() => (row ? (JSON.parse(row) as ImageRow) : null), [row]);
}
