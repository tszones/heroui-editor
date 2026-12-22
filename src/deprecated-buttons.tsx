/** The three toolbar buttons of 0.8. */
import type { LexicalEditor } from 'lexical';
import type { ReactNode } from 'react';
import { warnOld } from './deprecation.ts';
import { EditorButton, type EditorButtonFlag } from './editor-button.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import {
  commandLabel,
  currentCommand,
  type EditorFormatCommand,
  type EditorToolbarAction,
} from './editor-toolbar-commands.ts';

interface OldButtonProps {
  children?: ReactNode;
  className?: string;
  tooltip?: ReactNode;
}

/** @deprecated Use `EditorButton`. */
export function EditorToggleButton(
  props: OldButtonProps & { command: EditorFormatCommand; label?: string }
) {
  warnOld('EditorToggleButton', 'EditorButton');
  return <EditorButton {...props} command={currentCommand(props.command)} />;
}

/** @deprecated Use `EditorButton` with `command`, or `label` and `onPress`. */
export function EditorActionButton({
  action,
  label,
  onAction,
  ...props
}: OldButtonProps & {
  action?: EditorToolbarAction;
  isDisabled?: EditorButtonFlag;
  label?: string;
  onAction?: (editor: LexicalEditor) => void;
}) {
  warnOld(
    'EditorActionButton',
    'EditorButton: `action` is `command`, `onAction` is `onPress`'
  );
  const messages = useEditorMessages();
  if (action && !onAction)
    return <EditorButton {...props} command={action} label={label} />;
  if (!onAction)
    throw new Error('EditorActionButton requires an action or onAction.');
  const name = label ?? (action && commandLabel(action, messages));
  if (!name)
    throw new Error('EditorActionButton requires a label for a custom action.');
  return <EditorButton {...props} label={name} onPress={onAction} />;
}

/** @deprecated Use `EditorButton`; `onCommand` is `onPress`. */
export function EditorCommandButton({
  onCommand,
  ...props
}: OldButtonProps & {
  isActive?: EditorButtonFlag;
  isDisabled?: EditorButtonFlag;
  label: string;
  onCommand: (editor: LexicalEditor) => void;
}) {
  warnOld('EditorCommandButton', 'EditorButton: `onCommand` is `onPress`');
  return <EditorButton {...props} onPress={onCommand} />;
}
