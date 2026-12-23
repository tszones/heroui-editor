import type { LexicalEditor } from 'lexical';
import { type ReactNode, useCallback } from 'react';
import { CommandIcon } from './command-icon.tsx';
import type { EditorControlState } from './editor-control-store.ts';
import { useEditorMessages } from './editor-messages.tsx';
import {
  assertCommand,
  commandLabel,
  type EditorButtonCommand,
  isCommandActive,
  isCommandDisabled,
  isToggleCommand,
  offersCommand,
  runEditorCommand,
} from './editor-toolbar-commands.ts';
import { IconButton } from './icon-button.tsx';
import { hasShortcut } from './shortcuts.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useEditorSelector } from './use-editor-selector.ts';

/** Fixed, or read from the selection and the undo history. */
export type EditorButtonFlag =
  | boolean
  | ((state: EditorControlState) => boolean);

interface EditorButtonLook {
  /** Icon. Built-in commands bring their own. */
  children?: ReactNode;
  className?: string;
  /** Shown on hover instead of the name. */
  tooltip?: ReactNode;
  /** Shows the button as pressed. Formats follow the selection by default. */
  isActive?: EditorButtonFlag;
  /** A read-only document disables every button. */
  isDisabled?: EditorButtonFlag;
}

export type EditorButtonProps = EditorButtonLook &
  (
    | {
        /** Something the editor can already do, e.g. `bold`, `h2` or `undo`. */
        command: EditorButtonCommand;
        /** Accessible name and tooltip. Defaults to the one in `messages`. */
        label?: string;
        onPress?: undefined;
      }
    | {
        command?: undefined;
        /** Accessible name and tooltip. */
        label: string;
        /** Runs with the editor around the button, never while it is read-only. */
        onPress: (editor: LexicalEditor) => void;
      }
  );

function resolve(flag: EditorButtonFlag, state: EditorControlState): boolean {
  return typeof flag === 'function' ? flag(state) : flag;
}

/** A button for `toolbar` and `selectionToolbar`. */
export function EditorButton({
  children,
  className,
  command,
  isActive,
  isDisabled = false,
  label,
  onPress,
  tooltip,
}: EditorButtonProps) {
  if (command !== undefined) assertCommand(command);
  const editor = useEditorComposer();
  const messages = useEditorMessages();
  const toggles =
    isActive !== undefined ||
    (command !== undefined && isToggleCommand(command));
  const active = useEditorSelector((state) =>
    isActive === undefined
      ? command !== undefined && isCommandActive(command, state.selection)
      : resolve(isActive, state)
  );
  const disabled = useEditorSelector(
    (state) =>
      !state.editable ||
      (command !== undefined && isCommandDisabled(command, state)) ||
      resolve(isDisabled, state)
  );
  const press = useCallback(() => {
    if (command !== undefined) runEditorCommand(editor, command);
    else if (editor.isEditable()) onPress?.(editor);
  }, [command, editor, onPress]);
  const name = label ?? (command && commandLabel(command, messages));
  if (!name || (command === undefined && !onPress))
    throw new Error(
      '[heroui-editor] EditorButton needs `command`, for example <EditorButton command="bold" />, or both `label` and `onPress`.'
    );
  if (command !== undefined && !offersCommand(editor, command)) return null;
  return (
    <IconButton
      className={className}
      data-editor-control={command ?? 'custom'}
      isDisabled={disabled}
      isSelected={toggles ? active : undefined}
      label={name}
      onPress={press}
      shortcut={command && hasShortcut(command) ? command : undefined}
      tooltip={tooltip}
    >
      {children ?? (command && <CommandIcon command={command} />)}
    </IconButton>
  );
}
