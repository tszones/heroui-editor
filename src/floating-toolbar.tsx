import { Bold, Code, Italic, Strikethrough, Underline } from 'lucide-react';
import type { ReactNode } from 'react';
import { EditorAlignmentMenu } from './block-format-controls.tsx';
import { EditorBlockTypeMenu } from './block-select.tsx';
import type { InlineFormat } from './blocks.ts';
import { EditorColorMenu } from './color-menu.tsx';
import { CommandButtons } from './defined-commands.tsx';
import { useEditorVariants } from './editor-variants.tsx';
import { EditorOverlayScope } from './overlay-scope.tsx';
import { SelectionToolbar } from './selection-toolbar.tsx';
import { SelectionCellsTools } from './selection-toolbar-cells.tsx';
import { useSelectionToolbar } from './selection-toolbar-context.tsx';
import {
  SelectionCommentButton,
  SelectionLinkButton,
  SelectionMoreMenu,
} from './selection-toolbar-controls.tsx';
import { ToolbarDivider } from './toolbar-groups.tsx';
import { EditorToggleButton } from './toolbar-primitives.tsx';

const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['strikethrough', Strikethrough],
  ['code', Code],
] as const;

/** Below this width the last formats and alignment move into the menu. */
const FULL_WIDTH = 480;

const compactMenu: readonly InlineFormat[] = [
  'strikethrough',
  'code',
  'subscript',
  'superscript',
];

function Controls({ start }: { start?: ReactNode }) {
  const { availableWidth, can } = useSelectionToolbar();
  const compact = availableWidth < FULL_WIDTH;
  return (
    <div className="flex items-center gap-0.5">
      {start}
      {can.block ? <EditorBlockTypeMenu className="w-36 min-w-20" /> : null}
      {can.block && can.inline ? <ToolbarDivider /> : null}
      {can.inline
        ? formats.slice(0, compact ? 3 : undefined).map(([command, Icon]) => (
            <EditorToggleButton key={command} command={command}>
              <Icon aria-hidden="true" className="size-4" />
            </EditorToggleButton>
          ))
        : null}
      {can.color ? (
        <>
          <ToolbarDivider />
          <EditorColorMenu />
          {compact ? null : <EditorAlignmentMenu />}
        </>
      ) : null}
      {can.cells || (can.link && !compact) ? <ToolbarDivider /> : null}
      <SelectionCellsTools />
      <SelectionLinkButton />
      <SelectionCommentButton />
      <CommandButtons place="selection" />
      <SelectionMoreMenu formats={compact ? compactMenu : undefined} />
    </div>
  );
}

/**
 * The built-in selection toolbar. `comments` adds a comment action and `start`
 * is a slot for the host's own action.
 */
export function FloatingToolbar({
  start,
  ...scope
}: {
  comments?: boolean;
  commentAuthor?: string;
  start?: ReactNode;
}) {
  const variants = useEditorVariants();
  return (
    <EditorOverlayScope {...scope}>
      <SelectionToolbar
        data-editor-overlay=""
        data-editor-variant-floating-toolbar={variants.floatingToolbar}
        className="rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [scrollbar-width:none] data-[view=tools]:overflow-x-auto [backdrop-filter:blur(var(--glass-blur,0px))]"
      >
        <Controls start={start} />
      </SelectionToolbar>
    </EditorOverlayScope>
  );
}
