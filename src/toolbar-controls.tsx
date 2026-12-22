import { Button, Tooltip } from '@heroui/react';
import { type LexicalEditor, REDO_COMMAND, UNDO_COMMAND } from 'lexical';
import { type LucideIcon, Redo2, Undo2 } from 'lucide-react';

import { useEditorMessages } from './editor-messages.tsx';
import { mirrored } from './mirrored-icon.tsx';

const iconClassName = 'size-4';

export function IconButton({
  label,
  icon: Icon,
  isDisabled,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  isDisabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Tooltip delay={600}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={label}
        isDisabled={isDisabled}
        onPress={onPress}
        className="size-8 min-w-8 rounded-md"
      >
        <Icon className={iconClassName} />
      </Button>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip>
  );
}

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
        isDisabled={!canUndo}
        onPress={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
      />
      <IconButton
        label={commands.redo}
        icon={RedoIcon}
        isDisabled={!canRedo}
        onPress={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
      />
    </>
  );
}
