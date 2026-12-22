import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $getSelection,
  $isRangeSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  type LexicalCommand,
  REDO_COMMAND,
  type TextFormatType,
  UNDO_COMMAND,
} from 'lexical';
import {
  Bold,
  Code,
  Italic,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';
import {
  type ReactNode,
  useCallback,
  useRef,
  useSyncExternalStore,
} from 'react';
import { BlockButton, type BlockKit } from './block-editor-parts.tsx';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { mirrored } from './mirrored-icon.tsx';
import { useToolbarKeys } from './toolbar-keys.ts';

const UndoIcon = mirrored(Undo2);
const RedoIcon = mirrored(Redo2);

const formats = [
  ['bold', Bold, '⌘B'],
  ['italic', Italic, '⌘I'],
  ['underline', Underline, '⌘U'],
  ['strikethrough', Strikethrough, '⇧⌘S'],
  ['code', Code, '⌘E'],
] as const;

export type ToolbarFormat = (typeof formats)[number][0];

function $hasFormat(format: TextFormatType) {
  const selection = $getSelection();
  return $isRangeSelection(selection) && selection.hasFormat(format);
}

/** Lexical announces what can be undone; it has no way to ask. */
function useHistoryState(command: LexicalCommand<boolean>) {
  const [editor] = useLexicalComposerContext();
  const possible = useRef(false);
  const subscribe = useCallback(
    (notify: () => void) =>
      editor.registerCommand(
        command,
        (value) => {
          possible.current = value;
          notify();
          return false;
        },
        COMMAND_PRIORITY_LOW
      ),
    [editor, command]
  );
  return useSyncExternalStore(
    subscribe,
    () => possible.current,
    () => false
  );
}

// Not boxes of their own: a tool can then open a full row under the toolbar.
const group = 'contents [&>:first-child]:ms-1.5';

/** A row of buttons: one stop for Tab, the arrow keys move inside it. */
export function BlockToolbarRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [editor] = useLexicalComposerContext();
  const keys = useToolbarKeys(editor);
  const { commands } = useEditorMessages();
  return (
    <div
      role="toolbar"
      aria-label={commands.formatting}
      {...keys}
      className={cn('flex min-w-0 shrink-0 items-center gap-0.5', className)}
    >
      {children}
    </div>
  );
}

/** Bold and its companions, or the ones you name. */
export function FormatButtons({
  formats: shown,
}: {
  formats?: readonly ToolbarFormat[];
}) {
  const { formats: names } = useEditorMessages();
  return (
    <div className={group}>
      {formats.map(([format, icon, shortcut]) =>
        shown && !shown.includes(format) ? null : (
          <BlockButton
            key={format}
            icon={icon}
            label={names[format]}
            shortcut={shortcut}
            isActive={() => $hasFormat(format)}
            onPress={(editor) =>
              editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)
            }
          />
        )
      )}
    </div>
  );
}

/** The buttons each block brings along. */
export function BlockTools({ blocks }: { blocks: readonly BlockKit[] }) {
  return blocks.map(({ name, Tools }) =>
    Tools ? (
      <div key={name} className={group}>
        <Tools />
      </div>
    ) : null
  );
}

function HistoryButtons() {
  const { commands } = useEditorMessages();
  const canUndo = useHistoryState(CAN_UNDO_COMMAND);
  const canRedo = useHistoryState(CAN_REDO_COMMAND);
  return (
    <div className="contents [&>:first-child]:ms-auto">
      <BlockButton
        icon={UndoIcon}
        label={commands.undo}
        isDisabled={!canUndo}
        onPress={(editor) => editor.dispatchCommand(UNDO_COMMAND, undefined)}
      />
      <BlockButton
        icon={RedoIcon}
        label={commands.redo}
        isDisabled={!canRedo}
        onPress={(editor) => editor.dispatchCommand(REDO_COMMAND, undefined)}
      />
    </div>
  );
}

/** Each block's own buttons, then bold and its companions, then undo. */
export function BlockToolbar({ blocks }: { blocks: readonly BlockKit[] }) {
  return (
    <BlockToolbarRow className="flex-wrap border-b border-separator bg-surface py-1.5 ps-0.5 pe-2 text-surface-foreground">
      <BlockTools blocks={blocks} />
      <FormatButtons />
      <HistoryButtons />
    </BlockToolbarRow>
  );
}
