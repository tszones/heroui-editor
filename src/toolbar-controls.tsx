import { Button, Tooltip } from '@heroui/react';
import { type LexicalEditor, REDO_COMMAND, UNDO_COMMAND } from 'lexical';
import { type LucideIcon, Redo2, Undo2 } from 'lucide-react';

import { useEditorMessages } from './editor-messages.tsx';
import { mirrored } from './mirrored-icon.tsx';
import { type ShortcutId, ShortcutTip, useShortcut } from './shortcuts.tsx';

const iconClassName = 'size-4';

export function IconButton({
  label,
  icon: Icon,
  shortcut,
  isDisabled,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  shortcut?: ShortcutId;
  isDisabled?: boolean;
  onPress: () => void;
}) {
  const { text, render } = useShortcut(shortcut);
  return (
    <Tooltip delay={600}>
      <Button
        render={render}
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
      <Tooltip.Content>
        <ShortcutTip label={label} text={text} />
      </Tooltip.Content>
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
