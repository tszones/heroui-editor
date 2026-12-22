import type { LexicalEditor, NodeKey } from 'lexical';
import { useCallback, useState } from 'react';
import { updateBlockData } from './block-node.ts';

interface Draft {
  saved: object;
  shown: object;
}

/**
 * The fields a view shows. Lexical saves a change a moment after the keystroke,
 * and by then React has put the old text back into the field: the caret jumps
 * and a half-typed date is lost. So the new fields are shown at once.
 */
export function useBlockData(
  editor: LexicalEditor,
  key: NodeKey,
  saved: object
): [data: object, update: (patch: object) => void] {
  const [draft, setDraft] = useState<Draft | null>(null);
  // Forget it once saved, or undo would bring back fields the draft replaces.
  if (draft && draft.saved !== saved) setDraft(null);
  const update = useCallback(
    (patch: object) => {
      if (!editor.isEditable()) return;
      setDraft((current) => ({
        saved,
        shown: {
          ...(current?.saved === saved ? current.shown : saved),
          ...patch,
        },
      }));
      updateBlockData(editor, key, patch);
    },
    [editor, key, saved]
  );
  return [draft?.saved === saved ? draft.shown : saved, update];
}
