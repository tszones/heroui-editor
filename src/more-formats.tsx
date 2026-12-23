import { Button, Dropdown } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { Ellipsis } from 'lucide-react';
import { useFirstMessages } from './first-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { MoreFormatList } from './panels-on-demand.tsx';
import type { SelectionState } from './use-selection-state.ts';

const formats = ['highlight', 'subscript', 'superscript'] as const;

/** What the menu shows of the selection. */
export type ShownRareFormats = Pick<SelectionState, (typeof formats)[number]>;

export function MoreFormats({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: ShownRareFormats;
}) {
  const { moreFormats } = useFirstMessages();
  const active = formats.some(
    (format) => selection[format] && isFormatAllowed(editor, format)
  );
  return (
    <Dropdown>
      <Button
        isIconOnly
        aria-label={moreFormats.label}
        size="sm"
        variant={active ? 'secondary' : 'ghost'}
        className="size-8 min-w-8 rounded-md"
      >
        <Ellipsis className="size-4" />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <MoreFormatList editor={editor} selection={selection} />
      </Dropdown.Popover>
    </Dropdown>
  );
}
