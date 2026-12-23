import type { BaseSelection, LexicalEditor } from 'lexical';
import { createContext, useCallback, useContext, useState } from 'react';
import { captureSelection } from './link-url.ts';
import { ImageInsertDialog } from './panels-on-demand.tsx';

/** False when the host replaced the built-in image node. */
export const BuiltInImageContext = createContext(true);

export function useBuiltInImage() {
  return useContext(BuiltInImageContext);
}

export function useImageInsertion(editor: LexicalEditor) {
  const [request, setRequest] = useState<{
    selection: BaseSelection | null;
  } | null>(null);
  const openImage = useCallback(
    (selection = captureSelection(editor)) => {
      if (editor.isEditable()) setRequest({ selection });
    },
    [editor]
  );
  const imageDialog = request ? (
    <ImageInsertDialog
      editor={editor}
      selection={request.selection}
      onClose={() => setRequest(null)}
    />
  ) : null;
  return { openImage, imageDialog };
}
