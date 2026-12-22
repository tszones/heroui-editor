import { Button, Tooltip } from '@heroui/react';
import type { LexicalEditor, NodeKey } from 'lexical';
import { Minus, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';

import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import type { editTable } from './table-edit.ts';
import type {
  TableHoverSelection,
  // The selection type is re-exported with the view below.
} from './table-hover-measure.ts';
import { TableHoverSession } from './table-hover-session.ts';

/** Pointer, touch, keyboard and scroll tracking for the table hover controls. */
export function useTableHover(
  editor: LexicalEditor,
  enabled: boolean,
  selectsBlocks: boolean
) {
  const [active, setActive] = useState<TableHoverSelection | null>(null);
  const bind = useCallback(
    (container: HTMLDivElement | null) => {
      if (!container || !enabled) return;
      const session = new TableHoverSession(
        editor,
        container,
        setActive,
        selectsBlocks
      );
      return session.start();
    },
    [editor, enabled, selectsBlocks]
  );
  return { active: enabled ? active : null, bind };
}

const buttonClassName =
  'group size-5 min-w-5 shrink-0 rounded-md bg-transparent p-0 text-inherit hover:bg-transparent pointer-coarse:size-11 pointer-coarse:min-w-11 pointer-coarse:rounded-md';
const visualClassName =
  'flex size-5 shrink-0 items-center justify-center rounded-md border border-separator bg-overlay text-muted shadow-surface transition-colors group-hover:bg-default group-hover:text-foreground group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-focus motion-reduce:transition-none';

function HoverButton({
  label,
  icon: Icon,
  onPress,
  alignClassName,
  disabled = false,
}: {
  label: string;
  icon: typeof Plus;
  onPress: () => void;
  alignClassName: string;
  disabled?: boolean;
}) {
  return (
    <Tooltip delay={600}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={label}
        className={buttonClassName}
        isDisabled={disabled}
        onPress={onPress}
      >
        <span
          data-table-hover-visual
          className={cn(
            visualClassName,
            alignClassName,
            disabled && 'opacity-40'
          )}
        >
          <Icon aria-hidden="true" className="size-3 pointer-coarse:size-3.5" />
        </span>
      </Button>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip>
  );
}

export function TableHoverActions({
  selection,
  onAction,
}: {
  selection: TableHoverSelection;
  onAction: (cellKey: NodeKey, action: Parameters<typeof editTable>[2]) => void;
}) {
  const { table } = useEditorMessages();
  return (
    <>
      <div
        data-table-hover-actions="row"
        className="fixed z-30 flex flex-col gap-0.5 in-data-block-dragging:invisible pointer-coarse:gap-0"
        style={{ top: selection.rowTop, left: selection.rowLeft }}
      >
        <HoverButton
          label={table.below}
          icon={Plus}
          alignClassName="pointer-coarse:mt-auto pointer-coarse:mb-0.5"
          onPress={() => onAction(selection.cellKey, 'below')}
        />
        <HoverButton
          label={table.deleteRow}
          icon={Minus}
          alignClassName="pointer-coarse:mt-0.5 pointer-coarse:mb-auto"
          onPress={() => onAction(selection.cellKey, 'deleteRow')}
        />
      </div>
      <div
        data-table-hover-actions="column"
        className="fixed z-30 flex gap-0.5 in-data-block-dragging:invisible pointer-coarse:gap-0"
        style={{ top: selection.columnTop, left: selection.columnLeft }}
      >
        <HoverButton
          label={table.right}
          icon={Plus}
          alignClassName="pointer-coarse:ms-auto pointer-coarse:me-0.5 pointer-coarse:mt-auto pointer-coarse:mb-0.5"
          onPress={() => onAction(selection.cellKey, 'right')}
        />
        <HoverButton
          label={table.deleteColumn}
          icon={Minus}
          alignClassName="pointer-coarse:ms-0.5 pointer-coarse:me-auto pointer-coarse:mt-auto pointer-coarse:mb-0.5"
          disabled={!selection.canDeleteColumn}
          onPress={() => onAction(selection.cellKey, 'deleteColumn')}
        />
      </div>
    </>
  );
}
