import { type LexicalEditor, REDO_COMMAND, UNDO_COMMAND } from 'lexical';
import { Redo2, Undo2 } from 'lucide-react';

import { useEditorMessages } from './editor-messages.tsx';
import { IconButton } from './icon-button.tsx';
import { mirrored } from './mirrored-icon.tsx';

const UndoIcon = mirrored(Undo2);
const RedoIcon = mirrored(Redo2);

export function HistoryButtons({
  editor,
  canUndo,
  canRedo,
}: {
  editor: LexicalEditor;
  canUndo: boolean;
  canRedo: boolean;
}) {
  const { commands } = useEditorMessages();
  return (
    <>
      <IconButton
        label={commands.undo}
        icon={UndoIcon}
        shortcut="undo"
        isDisabled={!canUndo}
        onPress={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
      />
      <IconButton
        label={commands.redo}
        icon={RedoIcon}
        shortcut="redo"
        isDisabled={!canRedo}
        onPress={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
      />
    </>
  );
}
