'use client';

import {
  EditorAlignmentMenu,
  EditorBlockTypeMenu,
  EditorColorMenu,
  EditorToggleButton,
  SelectionCommentButton,
  SelectionLinkButton,
  SelectionMoreMenu,
  SelectionToolbar,
} from 'heroui-editor';
import { Bold, Code, Italic, Strikethrough, Underline } from 'lucide-react';
import type { ReactNode } from 'react';

const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['strikethrough', Strikethrough],
  ['code', Code],
] as const;

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-separator" />;
}

/** One row with the block type written out. Pass your own menu or action. */
export function StandardSelectionToolbar({
  start,
  blockMenu = <EditorBlockTypeMenu className="w-36 min-w-20" />,
}: {
  start?: ReactNode;
  blockMenu?: ReactNode;
}) {
  return (
    <SelectionToolbar
      data-editor-overlay=""
      className="rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [scrollbar-width:none] data-[view=tools]:overflow-x-auto"
    >
      {({ can, availableWidth }) => {
        const roomy = availableWidth >= 480;
        return (
          <div className="flex items-center gap-0.5">
            {start}
            {can.block ? blockMenu : null}
            {can.inline ? (
              <>
                <Divider />
                {formats.slice(0, roomy ? 5 : 3).map(([command, Icon]) => (
                  <EditorToggleButton key={command} command={command}>
                    <Icon aria-hidden="true" className="size-4" />
                  </EditorToggleButton>
                ))}
                <Divider />
                <EditorColorMenu />
                {roomy ? <EditorAlignmentMenu /> : null}
              </>
            ) : null}
            <SelectionLinkButton />
            <SelectionCommentButton />
            <SelectionMoreMenu
              formats={
                roomy ? ['subscript', 'superscript'] : ['strikethrough', 'code']
              }
            />
          </div>
        );
      }}
    </SelectionToolbar>
  );
}
