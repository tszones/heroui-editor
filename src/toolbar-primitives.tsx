import { Button, ToggleButton, Tooltip } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { type ReactNode, useCallback } from 'react';
import { cn } from './cn.ts';
import type { EditorControlState } from './editor-control-store.ts';
import { useEditorMessages } from './editor-messages.tsx';
import {
  type EditorFormatCommand,
  type EditorToolbarAction,
  formatCommandLabel,
  isFormatCommandActive,
  isToolbarActionDisabled,
  runFormatCommand,
  runToolbarAction,
  toolbarActionLabel,
} from './editor-toolbar-commands.ts';
import {
  type ShortcutId,
  ShortcutTip,
  shortcuts,
  useShortcut,
} from './shortcuts.tsx';
import { useEditorComposer, useEditorSelector } from './use-editor-selector.ts';

const controlClassName = 'size-8 min-w-8 rounded-md';

type ControlFlag =
  | boolean
  | ((state: EditorControlState) => boolean)
  | undefined;

function resolveFlag(
  flag: ControlFlag,
  state: EditorControlState,
  fallback: boolean
): boolean {
  if (typeof flag === 'function') return flag(state);
  if (typeof flag === 'boolean') return flag;
  return fallback;
}

function shortcutOf(control: string): ShortcutId | undefined {
  const id = control === 'strike' ? 'strikethrough' : control;
  return id in shortcuts ? (id as ShortcutId) : undefined;
}

function EditorControl({
  children,
  className,
  control,
  isDisabled,
  isSelected,
  label,
  onPress,
  tooltip,
}: {
  children?: ReactNode;
  className?: string;
  control: string;
  isDisabled: boolean;
  isSelected?: boolean;
  label: string;
  onPress: () => void;
  tooltip?: ReactNode;
}) {
  const { text, render } = useShortcut(shortcutOf(control));
  const shared = {
    render,
    'aria-label': label,
    className: cn(controlClassName, className),
    'data-editor-control': control,
    isDisabled,
    isIconOnly: true as const,
    onPress,
    size: 'sm' as const,
    type: 'button' as const,
    variant: 'ghost' as const,
  };
  const button =
    isSelected === undefined ? (
      <Button {...shared}>{children}</Button>
    ) : (
      <ToggleButton {...shared} isSelected={isSelected}>
        {children}
      </ToggleButton>
    );
  return (
    <Tooltip delay={600}>
      {button}
      <Tooltip.Content>
        {tooltip ?? <ShortcutTip label={label} text={text} />}
      </Tooltip.Content>
    </Tooltip>
  );
}

/** Formatting toggle. Active state follows the current selection. */
export function EditorToggleButton({
  children,
  className,
  command,
  label,
  tooltip,
}: {
  children?: ReactNode;
  className?: string;
  command: EditorFormatCommand;
  label?: string;
  tooltip?: ReactNode;
}) {
  const editor = useEditorComposer();
  const messages = useEditorMessages();
  const selected = useEditorSelector((state) =>
    isFormatCommandActive(command, state.selection)
  );
  const disabled = useEditorSelector((state) => !state.editable);
  const onPress = useCallback(
    () => runFormatCommand(editor, command),
    [command, editor]
  );
  return (
    <EditorControl
      className={className}
      control={command}
      isDisabled={disabled}
      isSelected={selected}
      label={label ?? formatCommandLabel(command, messages)}
      onPress={onPress}
      tooltip={tooltip}
    >
      {children}
    </EditorControl>
  );
}

/** Undo, redo, clear formatting, or a custom editor action. */
export function EditorActionButton({
  action,
  children,
  className,
  isDisabled,
  label,
  onAction,
  tooltip,
}: {
  action?: EditorToolbarAction;
  children?: ReactNode;
  className?: string;
  isDisabled?: ControlFlag;
  label?: string;
  onAction?: (editor: LexicalEditor) => void;
  tooltip?: ReactNode;
}) {
  const editor = useEditorComposer();
  const messages = useEditorMessages();
  const disabled = useEditorSelector(
    (state) =>
      (action && !onAction
        ? isToolbarActionDisabled(action, state)
        : !state.editable) || resolveFlag(isDisabled, state, false)
  );
  const onPress = useCallback(() => {
    if (!editor.isEditable()) return;
    if (onAction) onAction(editor);
    else if (action) runToolbarAction(editor, action);
  }, [action, editor, onAction]);
  if (!action && !onAction) {
    throw new Error('EditorActionButton requires an action or onAction.');
  }
  if (!action && !label) {
    throw new Error('EditorActionButton requires a label for a custom action.');
  }
  return (
    <EditorControl
      className={className}
      control={action ?? 'action'}
      isDisabled={disabled}
      label={label ?? (action ? toolbarActionLabel(action, messages) : '')}
      onPress={onPress}
      tooltip={tooltip}
    >
      {children}
    </EditorControl>
  );
}

/** Arbitrary command with explicit active and disabled state. */
export function EditorCommandButton({
  children,
  className,
  isActive,
  isDisabled,
  label,
  onCommand,
  tooltip,
}: {
  children?: ReactNode;
  className?: string;
  isActive?: ControlFlag;
  isDisabled?: ControlFlag;
  label: string;
  onCommand: (editor: LexicalEditor) => void;
  tooltip?: ReactNode;
}) {
  const editor = useEditorComposer();
  const tracksActive = isActive !== undefined;
  const active = useEditorSelector((state) =>
    tracksActive ? resolveFlag(isActive, state, false) : false
  );
  const disabled = useEditorSelector(
    (state) => !state.editable || resolveFlag(isDisabled, state, false)
  );
  const onPress = useCallback(() => {
    if (!editor.isEditable()) return;
    onCommand(editor);
  }, [editor, onCommand]);
  return (
    <EditorControl
      className={className}
      control="command"
      isDisabled={disabled}
      isSelected={tracksActive ? active : undefined}
      label={label}
      onPress={onPress}
      tooltip={tooltip}
    >
      {children}
    </EditorControl>
  );
}
