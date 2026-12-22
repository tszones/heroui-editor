'use client';

import { Button, ToggleButton, Toolbar, Tooltip } from '@heroui/react';
import {
  toggleInlineFormat,
  useEditorMessages,
  useSelectionState,
} from 'heroui-editor';
import {
  REDO_COMMAND,
  UNDO_COMMAND,
  useLexicalComposerContext,
} from 'heroui-editor/runtime';
import { Bold, Code, Italic, Redo2, Underline, Undo2 } from 'lucide-react';

// Reorder these entries or remove a button to fit your app.
const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['code', Code],
] as const;

export function FormatToolbar() {
  const [editor] = useLexicalComposerContext();
  const { selection, canUndo, canRedo } = useSelectionState();
  const labels = useEditorMessages();
  const history = [
    [labels.commands.undo, Undo2, UNDO_COMMAND, canUndo],
    [labels.commands.redo, Redo2, REDO_COMMAND, canRedo],
  ] as const;

  return (
    <Toolbar
      aria-label={labels.commands.formatting}
      className="flex w-full shrink-0 flex-wrap items-center gap-0.5 border-b border-separator px-1 py-1.5 sm:gap-1 sm:p-2 [&>button]:w-8 [&>button]:min-w-8 [&>button]:rounded-md"
    >
      {formats.map(([format, Icon]) => (
        <Tooltip key={format} delay={500}>
          <ToggleButton
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={labels.formats[format]}
            isSelected={selection[format]}
            onPress={() => toggleInlineFormat(editor, format)}
          >
            <Icon className="size-4" aria-hidden="true" />
          </ToggleButton>
          <Tooltip.Content>{labels.formats[format]}</Tooltip.Content>
        </Tooltip>
      ))}
      <span aria-hidden="true" className="h-4 w-px bg-separator sm:mx-1" />
      {history.map(([label, Icon, command, enabled]) => (
        <Button
          key={command === UNDO_COMMAND ? 'undo' : 'redo'}
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={label}
          isDisabled={!enabled}
          onPress={() => editor.dispatchCommand(command, undefined)}
        >
          <Icon className="size-4 rtl:-scale-x-100" aria-hidden="true" />
        </Button>
      ))}
    </Toolbar>
  );
}
